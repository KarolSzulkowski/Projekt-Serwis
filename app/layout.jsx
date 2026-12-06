import "bootstrap/dist/css/bootstrap.min.css";
import "@fontsource-variable/dm-sans";
import "@fontsource/barlow-condensed/800.css";
import "@fontsource/barlow-condensed/200.css";
import "@fontsource/ibm-plex-mono/400.css";
import "./globals.css";
import Shell from "@/components/Shell";
export const metadata = {
  title: "Pitlane | Serwis samochodowy",
  description: "Dyspozytornia, analityka i rejestr napraw samochodowych.",
};
export default function Layout({ children }) {
  return (
    <html lang="pl">
      <body>
        <Shell>{children}</Shell>
      </body>
    </html>
  );
}
