/**
 * Blacks the page out from first paint until the project arrival overlay mounts.
 * Removes itself after a few seconds so content stays reachable if scripts fail.
 */
export function TransitionBootCover() {
  return (
    <script
      dangerouslySetInnerHTML={{
        __html: `(function(){try{if(matchMedia("(prefers-reduced-motion: reduce)").matches)return;var d=document.documentElement;d.classList.add("tr-boot");setTimeout(function(){d.classList.remove("tr-boot")},3500)}catch(e){}})();`,
      }}
    />
  )
}
