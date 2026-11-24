# ==========================================
# 1단계: Spring Boot 빌드
# ==========================================

# Java 25 JDK 환경
FROM eclipse-temurin:25-jdk AS build

# 컨테이너 내부 작업 폴더
WORKDIR /app

# Maven Wrapper 및 설정 파일 복사
COPY .mvn/ .mvn/
COPY mvnw pom.xml ./

# Maven Wrapper 실행 권한 부여
RUN chmod +x mvnw

# Maven 의존성 다운로드
RUN ./mvnw dependency:go-offline -B

# Spring Boot 소스코드 복사
COPY src/ src/

# Spring Boot JAR 파일 생성
RUN ./mvnw clean package -DskipTests -B


# ==========================================
# 2단계: Spring Boot 실행
# ==========================================

# Java 25 JRE 환경
FROM eclipse-temurin:25-jre

RUN apt-get update && apt-get install -y --no-install-recommends ffmpeg && rm -rf /var/lib/apt/lists/*

# 컨테이너 내부 작업 폴더
WORKDIR /app

# 빌드된 JAR 파일 복사
COPY --from=build /app/target/local-funding-0.0.1-SNAPSHOT.jar app.jar

# Spring Boot 기본 포트
EXPOSE 8080

# Spring Boot 실행
ENTRYPOINT ["java", "-jar", "app.jar"]