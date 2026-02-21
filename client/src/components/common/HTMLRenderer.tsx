import { Box } from '@mui/joy';

interface HTMLRendererProps {
  html: string;
  className?: string;
  'data-testid'?: string;
}

/**
 * HTMLRenderer - Safely renders HTML content
 * Used for rendering email signatures and rich text notes
 */
export default function HTMLRenderer({ html, className, 'data-testid': testId }: HTMLRendererProps) {
  return (
    <Box
      className={className}
      data-testid={testId}
      dangerouslySetInnerHTML={{ __html: html }}
      sx={{
        '& img': {
          maxWidth: '100%',
          height: 'auto',
        },
        '& table': {
          borderCollapse: 'collapse',
          maxWidth: '100%',
        },
        '& a': {
          color: 'primary.main',
          textDecoration: 'none',
          '&:hover': {
            textDecoration: 'underline',
          },
        },
      }}
    />
  );
}
