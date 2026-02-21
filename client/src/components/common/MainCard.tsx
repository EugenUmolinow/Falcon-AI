import { forwardRef, ReactNode } from 'react';
import { Sheet, CardContent, Typography, Box, Divider } from '@mui/joy';
import { SxProps } from '@mui/joy/styles/types';

interface MainCardProps {
  border?: boolean;
  boxShadow?: boolean;
  children: ReactNode;
  content?: boolean;
  contentClass?: string;
  contentSX?: SxProps;
  headerSX?: SxProps;
  darkTitle?: boolean;
  secondary?: ReactNode;
  shadow?: string;
  sx?: SxProps;
  title?: string | ReactNode;
  elevation?: number;
  [key: string]: any;
}

const MainCard = forwardRef<HTMLDivElement, MainCardProps>(function MainCard(
  {
    border = false,
    boxShadow = true,
    children,
    content = true,
    contentClass = '',
    contentSX = {},
    headerSX = {},
    darkTitle = false,
    secondary,
    shadow,
    sx = {},
    title,
    elevation = 0,
    ...others
  },
  ref
) {
  const lightShadow = '0 1px 3px 0 rgba(0, 0, 0, 0.1)';
  const strongShadow = '0 2px 14px 0 rgba(32, 40, 45, 0.08)';

  return (
    <Sheet
      ref={ref}
      {...others}
      className="berry-card"
      sx={{
        bgcolor: 'background.surface',
        border: border ? undefined : 'none !important',
        boxShadow: boxShadow ? shadow || lightShadow : 'none',
        transition: 'box-shadow 0.3s ease-in-out',
        ...(boxShadow && {
          ':hover': {
            boxShadow: strongShadow,
          },
        }),
        ...sx,
      }}
    >
      {/* Card header and action */}
      {title && (
        <Box
          sx={{
            p: 3,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            ...headerSX,
          }}
        >
          {!darkTitle && typeof title === 'string' && (
            <Typography level="title-lg">{title}</Typography>
          )}
          {darkTitle && typeof title === 'string' && (
            <Typography level="h3">{title}</Typography>
          )}
          {typeof title !== 'string' && title}
          {secondary && <Box>{secondary}</Box>}
        </Box>
      )}

      {/* Content & header divider */}
      {title && <Divider />}

      {/* Card content */}
      {content && (
        <CardContent sx={{ p: 3, ...contentSX }} className={contentClass}>
          {children}
        </CardContent>
      )}
      {!content && children}
    </Sheet>
  );
});

export default MainCard;
