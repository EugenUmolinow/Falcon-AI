import { Box } from '@mui/joy';
import AppBar from './AppBar';
import Footer from './Footer';
import AiAgentSidebar from '@/components/features/AiAgentSidebar';

interface MainLayoutProps {
  children: React.ReactNode;
}

export default function MainLayout({ children }: MainLayoutProps) {
  return (
    <Box sx={{ display: 'flex', minHeight: '100vh' }}>
      {/* AI Agent Sidebar - Left Column */}
      <AiAgentSidebar />
      
      {/* Content Area with AppBar - Right Column */}
      <Box
        sx={{
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
        }}
      >
        <AppBar />
        
        <Box
          component="main"
          sx={{
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
            overflowY: 'auto',
          }}
        >
          <Box sx={{ flex: 1, p: { xs: 2, sm: 3, md: 4 } }}>
            {children}
          </Box>
          <Footer />
        </Box>
      </Box>
    </Box>
  );
}
