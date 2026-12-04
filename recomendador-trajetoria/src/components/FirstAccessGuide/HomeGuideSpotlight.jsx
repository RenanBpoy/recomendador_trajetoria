import { useEffect, useId, useState } from 'react'
import { FloatingPortal } from '@floating-ui/react'

export default function HomeGuideSpotlight({ candle, mascot }) {
  const maskId = `home-guide-${useId().replace(/:/g, '')}`
  const [geometry, setGeometry] = useState(null)

  useEffect(() => {
    if (!candle || !mascot) return undefined
    let frame = 0
    function measure() {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => {
        const holes = [candle].map((element) => {
          const rect = element.getBoundingClientRect()
          return { x: rect.left - 14, y: rect.top - 14, width: rect.width + 28, height: rect.height + 28 }
        })
        const image = mascot.querySelector('img')
        const rect = (image || mascot).getBoundingClientRect()
        const portrait = { x: rect.left, y: rect.top, width: rect.width, height: rect.height, src: image?.currentSrc || image?.src }
        const next = { width: window.innerWidth, height: window.innerHeight, holes, portrait, busy: candle.getAttribute('aria-busy') === 'true' }
        setGeometry((current) => JSON.stringify(current) === JSON.stringify(next) ? current : next)
      })
    }
    const observer = new ResizeObserver(measure)
    observer.observe(candle)
    observer.observe(mascot)
    const imageObserver = new MutationObserver(measure)
    imageObserver.observe(mascot, { attributes: true, subtree: true, attributeFilter: ['src'] })
    imageObserver.observe(candle, { attributes: true, attributeFilter: ['aria-busy'] })
    window.addEventListener('resize', measure)
    window.addEventListener('scroll', measure, true)
    window.visualViewport?.addEventListener('resize', measure)
    window.visualViewport?.addEventListener('scroll', measure)
    measure()
    return () => {
      cancelAnimationFrame(frame)
      observer.disconnect()
      imageObserver.disconnect()
      window.removeEventListener('resize', measure)
      window.removeEventListener('scroll', measure, true)
      window.visualViewport?.removeEventListener('resize', measure)
      window.visualViewport?.removeEventListener('scroll', measure)
    }
  }, [candle, mascot])

  if (!geometry || geometry.busy) return null
  return (
    <FloatingPortal>
      <svg className="first-access-guide__home-spotlight" aria-hidden="true" focusable="false" width={geometry.width} height={geometry.height}>
        <defs>
          <filter id={`${maskId}-silhouette`} colorInterpolationFilters="sRGB">
            <feColorMatrix type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0" />
          </filter>
          <mask id={maskId} maskUnits="userSpaceOnUse" x="0" y="0" width={geometry.width} height={geometry.height}>
            <rect width={geometry.width} height={geometry.height} fill="white" />
            {geometry.holes.map((hole, index) => <rect key={index} {...hole} rx="20" fill="black" />)}
            {geometry.portrait.src
              ? <image href={geometry.portrait.src} x={geometry.portrait.x} y={geometry.portrait.y} width={geometry.portrait.width} height={geometry.portrait.height} filter={`url(#${maskId}-silhouette)`} />
              : <rect x={geometry.portrait.x} y={geometry.portrait.y} width={geometry.portrait.width} height={geometry.portrait.height} rx="20" fill="black" />}
          </mask>
        </defs>
        <rect width={geometry.width} height={geometry.height} fill="rgba(0, 8, 20, .82)" mask={`url(#${maskId})`} />
      </svg>
    </FloatingPortal>
  )
}
