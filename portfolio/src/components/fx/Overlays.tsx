/** The page-transition curtain, shared by every page. */
export function Overlays() {
  return (
    <div className="curtain on-blue" aria-hidden="true">
      <span className="curtain__mark">
        YA<i />
      </span>
    </div>
  );
}
