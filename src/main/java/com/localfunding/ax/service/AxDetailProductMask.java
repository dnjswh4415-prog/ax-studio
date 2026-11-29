package com.localfunding.ax.service;

import javax.imageio.ImageIO;
import java.awt.*;
import java.awt.geom.Ellipse2D;
import java.awt.image.BufferedImage;
import java.io.*;
import java.util.Arrays;
import java.util.Base64;
import java.util.Optional;

/**
 * Conservative, opt-in flat-background segmentation. No learned segmentation
 * model or remote mask endpoint is assumed. Reject unclear edges, tiny masks,
 * border-touching products and disconnected foreground. Keep interior pixels
 * unchanged; only background-connected pixels become transparent.
 */
final class AxDetailProductMask {
    static final int WIDTH=1600, HEIGHT=1200;
    private static final int MAX_PIXELS=6_000_000;
    private AxDetailProductMask(){}
    record Cutout(BufferedImage image,int sourceWidth,int sourceHeight){}
    private static BufferedImage decode(String data,int maxChars)throws IOException{
        if(data==null||data.length()>maxChars||!data.matches("^data:image/(jpeg|png);base64,[A-Za-z0-9+/=]+$"))throw new IOException("invalid image");
        byte[] bytes;
        try{bytes=Base64.getDecoder().decode(data.substring(data.indexOf(',')+1));}catch(IllegalArgumentException ex){throw new IOException("invalid image",ex);}
        try(var stream=ImageIO.createImageInputStream(new ByteArrayInputStream(bytes))){
            if(stream==null)throw new IOException("invalid image");
            var readers=ImageIO.getImageReaders(stream);
            if(!readers.hasNext())throw new IOException("invalid image");
            var reader=readers.next();
            try{
                reader.setInput(stream,true,true);
                int w=reader.getWidth(0),h=reader.getHeight(0);
                if(w<1||h<1||(long)w*h>MAX_PIXELS)throw new IOException("image too large");
                var image=reader.read(0);
                if(image==null)throw new IOException("invalid image");
                return image;
            }finally{reader.dispose();}
        }
    }
    private static int delta(int a,int b){
        return Math.max(Math.abs((a>>16&255)-(b>>16&255)),Math.max(Math.abs((a>>8&255)-(b>>8&255)),Math.abs((a&255)-(b&255))));
    }
    static Optional<Cutout> separate(String original)throws IOException{
        var image=decode(original,1_000_000);
        int w=image.getWidth(),h=image.getHeight(),n=w*h;
        if(w<160||h<160)return Optional.empty();
        int[] pixels=image.getRGB(0,0,w,h,null,0,w);
        // The median corner color alone is not sufficient: verify the entire perimeter.
        int[] corners={pixels[0],pixels[w-1],pixels[(h-1)*w],pixels[n-1]};
        int r=0,g=0,b=0;for(int c:corners){r+=c>>16&255;g+=c>>8&255;b+=c&255;}
        int bg=(r/4<<16)|(g/4<<8)|b/4;
        for(int x=0;x<w;x++)if(delta(pixels[x],bg)>22||delta(pixels[(h-1)*w+x],bg)>22)return Optional.empty();
        for(int y=0;y<h;y++)if(delta(pixels[y*w],bg)>22||delta(pixels[y*w+w-1],bg)>22)return Optional.empty();
        // Only remove pixels connected to the image edge. An interior white
        // logo or label is never classified by color alone.
        byte[] state=new byte[n];int[] queue=new int[n];int head=0,tail=0;
        for(int x=0;x<w;x++){tail=seed(x,pixels,state,queue,tail,bg);tail=seed((h-1)*w+x,pixels,state,queue,tail,bg);}
        for(int y=0;y<h;y++){tail=seed(y*w,pixels,state,queue,tail,bg);tail=seed(y*w+w-1,pixels,state,queue,tail,bg);}
        while(head<tail){
            int p=queue[head++],x=p%w,y=p/w;
            if(x>0)tail=seed(p-1,pixels,state,queue,tail,bg);
            if(x<w-1)tail=seed(p+1,pixels,state,queue,tail,bg);
            if(y>0)tail=seed(p-w,pixels,state,queue,tail,bg);
            if(y<h-1)tail=seed(p+w,pixels,state,queue,tail,bg);
        }
        int foreground=n-tail;
        if(foreground<n*.045||foreground>n*.80)return Optional.empty();
        int x0=w,y0=h,x1=-1,y1=-1,first=-1,distinct=0;
        for(int p=0;p<n;p++)if(state[p]==0){
            int x=p%w,y=p/w;
            x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);
            if(first<0)first=p;if(delta(pixels[p],bg)>48)distinct++;
        }
        int margin=Math.max(3,Math.min(w,h)/100);
        if(x0<margin||y0<margin||x1>=w-margin||y1>=h-margin||distinct<foreground*.35)return Optional.empty();
        // Reject scattered foreground or multiple objects rather than
        // silently deleting components. Four-connected major component.
        head=0;tail=0;state[first]=2;queue[tail++]=first;
        while(head<tail){
            int p=queue[head++],x=p%w,y=p/w;
            if(x>0)tail=component(p-1,state,queue,tail);
            if(x<w-1)tail=component(p+1,state,queue,tail);
            if(y>0)tail=component(p-w,state,queue,tail);
            if(y<h-1)tail=component(p+w,state,queue,tail);
        }
        if(tail<foreground*.985)return Optional.empty();
        int cw=x1-x0+1,ch=y1-y0+1;
        // A thin, ring-shaped object or a low-confidence sparse outline is unsafe.
        if(foreground<(long)cw*ch*.25)return Optional.empty();
        var cut=new BufferedImage(cw,ch,BufferedImage.TYPE_INT_ARGB);
        for(int y=0;y<ch;y++)for(int x=0;x<cw;x++){
            int p=(y+y0)*w+x+x0;
            if(state[p]!=1)cut.setRGB(x,y,pixels[p]|0xff000000);
        }
        return Optional.of(new Cutout(cut,w,h));
    }
    private static int seed(int p,int[] pixels,byte[] state,int[] queue,int tail,int bg){
        if(state[p]==0&&delta(pixels[p],bg)<=26){state[p]=1;queue[tail++]=p;}
        return tail;
    }
    private static int component(int p,byte[] state,int[] queue,int tail){
        if(state[p]==0){state[p]=2;queue[tail++]=p;}return tail;
    }
    static Color palette(String color){
        try{if(color!=null&&color.matches("#[0-9A-Fa-f]{6}"))return Color.decode(color);}catch(RuntimeException ignored){}
        return new Color(245,241,233);
    }
    static BufferedImage studio(Color paper){
        var out=new BufferedImage(WIDTH,HEIGHT,BufferedImage.TYPE_INT_RGB);
        Graphics2D g=out.createGraphics();
        g.setPaint(new GradientPaint(0,0,mix(paper,Color.WHITE,.22f),WIDTH,HEIGHT,mix(paper,Color.GRAY,.16f)));
        g.fillRect(0,0,WIDTH,HEIGHT);g.dispose();return out;
    }
    private static Color mix(Color a,Color b,float t){
        return new Color(Math.round(a.getRed()*(1-t)+b.getRed()*t),Math.round(a.getGreen()*(1-t)+b.getGreen()*t),Math.round(a.getBlue()*(1-t)+b.getBlue()*t));
    }
    static String backgroundReference(Color paper)throws IOException{
        var image=new BufferedImage(320,240,BufferedImage.TYPE_INT_RGB);
        var g=image.createGraphics();g.setColor(paper);g.fillRect(0,0,320,240);g.dispose();
        return inline(image,"jpeg");
    }
    static BufferedImage compose(Cutout cut,BufferedImage background,Color paper){
        var out=new BufferedImage(WIDTH,HEIGHT,BufferedImage.TYPE_INT_RGB);
        var g=out.createGraphics();
        g.setRenderingHint(RenderingHints.KEY_INTERPOLATION,RenderingHints.VALUE_INTERPOLATION_BICUBIC);
        g.setRenderingHint(RenderingHints.KEY_RENDERING,RenderingHints.VALUE_RENDER_QUALITY);
        var bg=background==null?studio(paper):background;
        double cover=Math.max((double)WIDTH/bg.getWidth(),(double)HEIGHT/bg.getHeight());
        int bw=(int)Math.ceil(bg.getWidth()*cover),bh=(int)Math.ceil(bg.getHeight()*cover);
        g.drawImage(bg,(WIDTH-bw)/2,(HEIGHT-bh)/2,bw,bh,null);
        var subject=cut.image();
        double scale=Math.min(1.0,Math.min(WIDTH*.70/subject.getWidth(),HEIGHT*.72/subject.getHeight()));
        int w=Math.max(1,(int)Math.round(subject.getWidth()*scale)),h=Math.max(1,(int)Math.round(subject.getHeight()*scale));
        int x=(WIDTH-w)/2,y=(int)(HEIGHT*.86)-h;
        // A subtle contact shadow, never a modification of the source pixels.
        g.setColor(new Color(0,0,0,22));
        g.fill(new Ellipse2D.Double(x+w*.08,y+h-8,w*.84,Math.max(10,h*.035)));
        g.drawImage(subject,x,y,w,h,null);g.dispose();
        return out;
    }
    static String render(Cutout cut,String background,Color paper)throws Exception{
        BufferedImage bg=background==null?null:decode(background,600_000);
        return AxDetailPageImageService.compress(inline(compose(cut,bg,paper),"png"));
    }
    private static String inline(BufferedImage image,String format)throws IOException{
        try(var out=new ByteArrayOutputStream()){
            if(!ImageIO.write(image,format,out))throw new IOException("unsupported image encoding");
            return "data:image/"+format+";base64,"+Base64.getEncoder().encodeToString(out.toByteArray());
        }
    }
}
