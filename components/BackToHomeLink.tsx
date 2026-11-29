import { followRoute } from './Header';

export default function BackToHomeLink({ onRoute }: { onRoute: (path: string) => void }) {
  return <a className="nawaya-back-to-home" href="/" onClick={event => followRoute(event, onRoute)}>
    العودة إلى الرئيسية
  </a>;
}
