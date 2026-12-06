import React from 'react';
import { Typography, TypographyProps } from '@mui/material';

interface Props extends TypographyProps {
  children: React.ReactNode;
  h1?: boolean;
  h2?: boolean;
  h3?: boolean;
  h4?: boolean;
  h5?: boolean;
  h6?: boolean;
  subtitle1?: boolean;
  subtitle2?: boolean;
  body1?: boolean;
  body2?: boolean;
  caption?: boolean;
  button?: boolean;
  overline?: boolean;
  inherit?: boolean;
  bold?: boolean;
  component?: React.ElementType;
}

function Text({
  children,
  h1 = false,
  h2 = false,
  h3 = false,
  h4 = false,
  h5 = false,
  h6 = false,
  subtitle1 = false,
  subtitle2 = false,
  body1 = false,
  body2 = false,
  caption = false,
  button = false,
  overline = false,
  inherit = false,
  bold = false,
  sx,
  ...rest
}: Props) {
  const variants = {
    h1,
    h2,
    h3,
    h4,
    h5,
    h6,
    subtitle1,
    subtitle2,
    body1,
    body2,
    caption,
    button,
    overline,
    inherit,
  };

  const variant = (Object.keys(variants) as (keyof typeof variants)[]).find(name => variants[name]);

  return (
    <Typography
      variant={variant ?? 'body1'}
      sx={[...(bold ? [{ fontWeight: 600 }] : []), ...(Array.isArray(sx) ? sx : [sx])]}
      {...rest}
    >
      {children}
    </Typography>
  );
}

export default Text;
