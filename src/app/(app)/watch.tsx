// Old address of the Watch list (notifications and links still say /watch): ads are now the first screen, the feed
import { Redirect } from 'expo-router';

export default function WatchRedirect() {
  return <Redirect href="/" />;
}
