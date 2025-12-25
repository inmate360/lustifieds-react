import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/NotFound";
import { Route, Switch } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import { ThemeProvider } from "./contexts/ThemeContext";
import Home from "./pages/Home";
import CityListings from "./pages/CityListings";
import ListingDetail from "./pages/ListingDetail";
import PostListing from "./pages/PostListing";
import MyListings from "./pages/MyListings";
import Profile from "./pages/Profile";
import Messages from "./pages/Messages";
import Favorites from "./pages/Favorites";
import Nearby from "./pages/Nearby";
import PremiumUpgrade from "./pages/PremiumUpgrade";
import EditListing from "./pages/EditListing";
import EditProfile from "./pages/EditProfile";

function Router() {
  return (
    <Switch>
      <Route path={"/"} component={Home} />
      <Route path="/city/:slug" component={CityListings} />
      <Route path="/listing/:id" component={ListingDetail} />
      <Route path="/post-listing" component={PostListing} />
      <Route path="/my-listings" component={MyListings} />
      <Route path="/profile" component={Profile} />
      <Route path="/profile/:id" component={Profile} />
      <Route path="/messages" component={Messages} />
      <Route path="/favorites" component={Favorites} />
      <Route path="/nearby" component={Nearby} />
      <Route path="/premium" component={PremiumUpgrade} />
      <Route path="/edit-listing/:id" component={EditListing} />
      <Route path="/edit-profile" component={EditProfile} />
      <Route path={"/404"} component={NotFound} />
      {/* Final fallback route */}
      <Route component={NotFound} />
    </Switch>
  );
}

// NOTE: About Theme
// - First choose a default theme according to your design style (dark or light bg), than change color palette in index.css
//   to keep consistent foreground/background color across components
// - If you want to make theme switchable, pass `switchable` ThemeProvider and use `useTheme` hook

function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider
        defaultTheme="dark"
        // switchable
      >
        <TooltipProvider>
          <Toaster />
          <Router />
        </TooltipProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;
