import type { MouseEventHandler } from 'react';
import type { StudioInteraction } from '../actions';
import { DesignButton, DesignLink, DesignText } from '../interaction';

export interface ActionButtonProps {
  interaction?: StudioInteraction;
  onClick?: MouseEventHandler<HTMLButtonElement | HTMLAnchorElement>;
  as?: string;
  className?: string;
  labelClassName?: string;
  label: string;
  'data-name'?: string;
  href?: string;
}

export function ActionButton({
  as = 'button',
  label,
  labelClassName,
  ...props
}: ActionButtonProps) {
  const text = <DesignText className={labelClassName}>{label}</DesignText>;
  return as === 'link' ? (
    <DesignLink {...props}>{text}</DesignLink>
  ) : (
    <DesignButton {...props}>{text}</DesignButton>
  );
}
