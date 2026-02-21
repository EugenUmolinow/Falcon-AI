import { forwardRef, ReactNode } from 'react';
import { Sheet, CardContent, Typography, Box, Divider } from '@mui/joy';
import { SxProps } from '@mui/joy/styles/types';

interface SubCardProps {
  children: ReactNode;
  className?: string;
  content?: boolean;
  contentClass?: string;
  darkTitle?: boolean;
  secondary?: ReactNode;
  sx?: SxProps;
  contentSX?: SxProps;
  footerSX?: SxProps;
  title?: string | ReactNode;
  actions?: ReactNode;
  [key: string]: any;
}

const SubCard = forwardRef<HTMLDivElement, SubCardProps>(function SubCard(
  {
    children,
    className,
    content = true,
    contentClass,
    darkTitle = false,
    secondary,
    sx = {},
    contentSX = {},
    footerSX = {},
    title,
    actions,
    ...others
  },
  ref
) {
  return (
    <Sheet
      ref={ref}
      className={`berry-card ${className || ''}`}
      {...others}
      sx={{
        bgcolor: 'background.surface',
        p: content ? 0 : 2.5,
        boxShadow: '0 1px 3px 0 rgba(0, 0, 0, 0.1)',
        transition: 'box-shadow 0.3s ease-in-out',
        ':hover': {
          boxShadow: '0 2px 14px 0 rgba(32, 40, 45, 0.08)',
        },
        ...sx,
      }}
    >
      {/* Card header and action */}
      {title && (
        <Box
          sx={{
            p: 2.5,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          {!darkTitle && typeof title === 'string' && (
            <Typography level="title-md">{title}</Typography>
          )}
          {darkTitle && typeof title === 'string' && (
            <Typography level="h4">{title}</Typography>
          )}
          {typeof title !== 'string' && title}
          {secondary && <Box>{secondary}</Box>}
        </Box>
      )}

      {/* Content & header divider */}
      {title && <Divider />}

      {/* Card content */}
      {content && (
        <CardContent sx={{ p: 2.5, ...contentSX }} className={contentClass || ''}>
          {children}
        </CardContent>
      )}
      {!content && children}

      {/* Actions & footer divider */}
      {actions && <Divider />}

      {actions && (
        <Box sx={{ p: 2.5, ...footerSX }}>
          {actions}
        </Box>
      )}
    </Sheet>
  );
});

export default SubCard;
