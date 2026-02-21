import { Switch, Route, useLocation } from "wouter";
import { CssVarsProvider } from '@mui/joy/styles';
import CssBaseline from '@mui/joy/CssBaseline';
import { QueryClientProvider, useQuery } from '@tanstack/react-query';
import { queryClient } from './lib/queryClient';
import { theme } from './styles/theme';
import { ThemeProvider } from './contexts/ThemeProvider';
import './styles/global.css';
import MainLayout from './components/layout/MainLayout';
import Dashboard from './pages/Dashboard';
import Orders from './pages/Orders';
import OrderDetail from './pages/OrderDetail';
import Carriers from './pages/Carriers';
import Offers from './pages/Offers';
import Bids from './pages/Bids';
import BidDetail from './pages/BidDetail';
import Tracking from './pages/Tracking';
import DispatchSettings from './pages/DispatchSettings';
import OrganizationSettings from './pages/OrganizationSettings';
import Drivers from './pages/Drivers';
import DriversNew from './pages/DriversNew';
import DriverDetail from './pages/DriverDetail';
import Vehicles from './pages/Vehicles';
import VehiclesNew from './pages/VehiclesNew';
import VehicleDetail from './pages/VehicleDetail';
import Units from './pages/Units';
import UnitsNew from './pages/UnitsNew';
import UnitDetail from './pages/UnitDetail';
import Brokers from './pages/dispatcher/Brokers';
import ProfileSettings from './pages/dispatcher/ProfileSettings';
import Finances from './pages/Finances';
import Owners from './pages/Owners';
import Login from './pages/Login';
import { useEffect } from 'react';

function ProtectedRoute({ component: Component }: { component: React.ComponentType }) {
  const [, setLocation] = useLocation();
  const { data: authData, isLoading } = useQuery<{ user: { id: number } }>({
    queryKey: ['/api/auth/me'],
    retry: false,
  });

  useEffect(() => {
    if (!isLoading && !authData?.user) {
      setLocation('/login');
    }
  }, [isLoading, authData, setLocation]);

  if (isLoading) {
    return <div>Loading...</div>;
  }

  if (!authData?.user) {
    return null;
  }

  return (
    <MainLayout>
      <Component />
    </MainLayout>
  );
}

function Router() {
  return (
    <Switch>
      <Route path="/login" component={Login} />
      <Route path="/">
        <ProtectedRoute component={Dashboard} />
      </Route>
      <Route path="/offers">
        <ProtectedRoute component={Offers} />
      </Route>
      <Route path="/bids/:id">
        <ProtectedRoute component={BidDetail} />
      </Route>
      <Route path="/bids">
        <ProtectedRoute component={Bids} />
      </Route>
      <Route path="/orders/:id">
        <ProtectedRoute component={OrderDetail} />
      </Route>
      <Route path="/orders">
        <ProtectedRoute component={Orders} />
      </Route>
      <Route path="/carriers">
        <ProtectedRoute component={Carriers} />
      </Route>
      <Route path="/drivers/new">
        <ProtectedRoute component={DriversNew} />
      </Route>
      <Route path="/drivers/:id/edit">
        <ProtectedRoute component={DriversNew} />
      </Route>
      <Route path="/drivers/:id">
        <ProtectedRoute component={DriverDetail} />
      </Route>
      <Route path="/drivers">
        <ProtectedRoute component={Drivers} />
      </Route>
      <Route path="/units/new">
        <ProtectedRoute component={UnitsNew} />
      </Route>
      <Route path="/units/:id">
        <ProtectedRoute component={UnitDetail} />
      </Route>
      <Route path="/units">
        <ProtectedRoute component={Units} />
      </Route>
      <Route path="/vehicles/new">
        <ProtectedRoute component={VehiclesNew} />
      </Route>
      <Route path="/vehicles/:id/edit">
        <ProtectedRoute component={VehiclesNew} />
      </Route>
      <Route path="/vehicles/:id">
        <ProtectedRoute component={VehicleDetail} />
      </Route>
      <Route path="/vehicles">
        <ProtectedRoute component={Vehicles} />
      </Route>
      <Route path="/brokers">
        <ProtectedRoute component={Brokers} />
      </Route>
      <Route path="/owners">
        <ProtectedRoute component={Owners} />
      </Route>
      <Route path="/tracking">
        <ProtectedRoute component={Tracking} />
      </Route>
      <Route path="/finances">
        <ProtectedRoute component={Finances} />
      </Route>
      <Route path="/settings/dispatch">
        <ProtectedRoute component={DispatchSettings} />
      </Route>
      <Route path="/settings/organizations">
        <ProtectedRoute component={OrganizationSettings} />
      </Route>
      <Route path="/profile-settings">
        <ProtectedRoute component={ProfileSettings} />
      </Route>
      <Route>
        <div>404 - Page Not Found</div>
      </Route>
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <CssVarsProvider theme={theme} defaultMode="system">
        <CssBaseline />
        <ThemeProvider>
          <Router />
        </ThemeProvider>
      </CssVarsProvider>
    </QueryClientProvider>
  );
}

export default App;
