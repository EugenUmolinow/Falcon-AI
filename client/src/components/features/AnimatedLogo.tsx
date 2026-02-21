import { Box } from '@mui/joy';
import aiGifPath from '@assets/ai (2)_1761288846927.gif';
import logoStaticPath from '@assets/logo_m_1767961036062.png';

interface AnimatedLogoProps {
  size?: number;
  onClick?: () => void;
  cursor?: 'pointer' | 'default';
}

export default function AnimatedLogo({ size = 40, onClick, cursor = 'default' }: AnimatedLogoProps) {
  return (
    <Box
      onClick={onClick}
      sx={{
        position: 'relative',
        width: size,
        height: size,
        cursor,
      }}
      data-testid="animated-logo"
    >
      {/* GIF layer */}
      <Box
        component="img"
        src={aiGifPath}
        alt="AI"
        sx={{
          position: 'absolute',
          top: 0,
          left: 0,
          width: '100%',
          height: '100%',
          borderRadius: 'md',
          animation: 'logoFadeGif 8s ease-in-out infinite',
          '@keyframes logoFadeGif': {
            '0%, 45%': { opacity: 1 },
            '50%, 95%': { opacity: 0 },
            '100%': { opacity: 1 },
          },
        }}
      />
      
      {/* Static PNG layer */}
      <Box
        component="img"
        src={logoStaticPath}
        alt="Falcon AI"
        sx={{
          position: 'absolute',
          top: 0,
          left: 0,
          width: '100%',
          height: '100%',
          borderRadius: 'md',
          animation: 'logoFadeStatic 8s ease-in-out infinite',
          '@keyframes logoFadeStatic': {
            '0%, 45%': { opacity: 0 },
            '50%, 95%': { opacity: 1 },
            '100%': { opacity: 0 },
          },
        }}
      />
    </Box>
  );
}
