/**
 * Loyiha chegarasi xaritasi (ArcGIS Maps SDK, faqat @arcgis/core — tugmalar shadcn'da).
 *  - `onChange` berilsa: chizish/tahrirlash rejimi (SketchViewModel);
 *  - aks holda faqat ko'rsatish.
 * Qiymat GeoJSON (WGS-84); xarita ichida Web Mercator. Bu modul og'ir — faqat lazy import qilinadi.
 */
import '@arcgis/core/assets/esri/themes/light/view.css'

import Basemap from '@arcgis/core/Basemap.js'
import Polygon from '@arcgis/core/geometry/Polygon.js'
import * as webMercatorUtils from '@arcgis/core/geometry/support/webMercatorUtils.js'
import Graphic from '@arcgis/core/Graphic.js'
import GraphicsLayer from '@arcgis/core/layers/GraphicsLayer.js'
import OpenStreetMapLayer from '@arcgis/core/layers/OpenStreetMapLayer.js'
import EsriMap from '@arcgis/core/Map.js'
import MapView from '@arcgis/core/views/MapView.js'
import SketchViewModel from '@arcgis/core/widgets/Sketch/SketchViewModel.js'
import { Eraser, MousePointerClick, PencilLine, Undo2, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'

import type { BoundaryGeometry, Position } from '@/Api/applications/types'
import { Button } from '@/Components/ui/button'
import { cn } from '@/Lib/utils'

import { fromEsriRings, toEsriRings } from './esriRings'

// Interfeysning primary rangiga yaqin; ArcGIS CSS o'zgaruvchilarini o'qimaydi
const FILL = {
  type: 'simple-fill' as const,
  color: [37, 99, 235, 0.18],
  outline: { color: [29, 78, 216, 1], width: 2 },
}
const UZBEKISTAN = { center: [64.6, 41.4] as [number, number], zoom: 5 }

interface BoundaryMapProps {
  value: BoundaryGeometry | null
  onChange?: (value: BoundaryGeometry | null) => void
  className?: string
}

type Mode = 'idle' | 'drawing'

function toGraphics(value: BoundaryGeometry): Graphic[] {
  return value.coordinates.map((polygon) => {
    const geographic = new Polygon({ rings: toEsriRings(polygon), spatialReference: { wkid: 4326 } })
    return new Graphic({ geometry: webMercatorUtils.geographicToWebMercator(geographic), symbol: FILL })
  })
}

function fromGraphics(graphics: Graphic[]): BoundaryGeometry | null {
  const rings = graphics.flatMap((g) => {
    if (!g.geometry) return []
    const geo = webMercatorUtils.webMercatorToGeographic(g.geometry) as Polygon
    return geo.rings.map((ring) => ring.map(([x, y]) => [+x.toFixed(7), +y.toFixed(7)] as Position))
  })
  return fromEsriRings(rings)
}

export default function BoundaryMap({ value, onChange, className }: BoundaryMapProps) {
  const { t } = useTranslation()
  const containerRef = useRef<HTMLDivElement>(null)
  const viewRef = useRef<MapView | null>(null)
  const layerRef = useRef<GraphicsLayer | null>(null)
  const sketchRef = useRef<SketchViewModel | null>(null)
  // Joriy qatlamda chizilgan qiymat (JSON). Xaritadan chiqqan qiymat qayta chizilmasin — aks holda
  // tahrirlash tanlovi yo'qoladi. Qatlam bilan birga tozalanadi (mount effekti cleanup'i).
  const lastEmitted = useRef<string | null>(null)
  const onChangeRef = useRef(onChange)
  const [mode, setMode] = useState<Mode>('idle')
  const editable = !!onChange

  useEffect(() => {
    onChangeRef.current = onChange
  })

  useEffect(() => {
    const layer = new GraphicsLayer()
    const map = new EsriMap({
      basemap: new Basemap({ baseLayers: [new OpenStreetMapLayer()], title: 'OpenStreetMap' }),
      layers: [layer],
    })
    const view = new MapView({
      container: containerRef.current!,
      map,
      ...UZBEKISTAN,
      constraints: { minZoom: 4 },
      ui: { components: ['zoom'] },
    })
    layerRef.current = layer
    viewRef.current = view

    let sketch: SketchViewModel | null = null
    if (editable) {
      const emit = () => {
        const next = fromGraphics(layer.graphics.toArray())
        lastEmitted.current = JSON.stringify(next)
        onChangeRef.current?.(next)
      }
      sketch = new SketchViewModel({
        view,
        layer,
        polygonSymbol: FILL,
        updateOnGraphicClick: true,
        defaultUpdateOptions: { tool: 'reshape', enableRotation: false, enableScaling: false },
      })
      sketch.on('create', (e) => {
        if (e.state === 'complete') emit()
        if (e.state === 'complete' || e.state === 'cancel') setMode('idle')
      })
      sketch.on('update', (e) => {
        if (e.state === 'complete') emit()
      })
      sketch.on('delete', emit)
      sketchRef.current = sketch
    }

    return () => {
      sketch?.destroy()
      view.destroy()
      viewRef.current = null
      layerRef.current = null
      sketchRef.current = null
      // lastEmitted — shu qatlamda nima chizilganini bildiradi. Qatlam yo'q bo'ldi: keyingi xaritada
      // qiymat qayta chizilishi shart (StrictMode ikki marta o'rnatadi; aks holda chegara ko'rinmay qolardi)
      lastEmitted.current = null
    }
  }, [editable])

  // Tashqaridan kelgan qiymat (saqlangan chegara, GeoJSON import, tozalash)
  useEffect(() => {
    const layer = layerRef.current
    const view = viewRef.current
    if (!layer || !view) return
    const serialized = JSON.stringify(value)
    if (serialized === lastEmitted.current) return
    lastEmitted.current = serialized
    sketchRef.current?.cancel()
    layer.removeAll()
    if (!value) return
    const graphics = toGraphics(value)
    layer.addMany(graphics)
    void view.when(() => view.goTo(graphics, { animate: false })).catch(() => undefined)
  }, [value, editable])

  const startDrawing = () => {
    setMode('drawing')
    void sketchRef.current?.create('polygon')
  }
  const clear = () => {
    sketchRef.current?.cancel()
    layerRef.current?.removeAll()
    lastEmitted.current = JSON.stringify(null)
    onChangeRef.current?.(null)
  }

  return (
    <div className={cn('relative overflow-hidden rounded-lg border bg-muted', className)}>
      <div ref={containerRef} className="absolute inset-0" />
      {editable && (
        <div className="absolute top-3 left-14 flex flex-wrap items-center gap-2">
          {mode === 'drawing' ? (
            <>
              <span className="flex items-center gap-2 rounded-md bg-background/95 px-3 py-1.5 text-sm shadow">
                <MousePointerClick className="size-4 text-primary" />
                {t('boundary.drawHint')}
              </span>
              <Button size="sm" variant="secondary" className="shadow" onClick={() => sketchRef.current?.undo()}>
                <Undo2 />
                {t('boundary.undo')}
              </Button>
              <Button size="sm" variant="secondary" className="shadow" onClick={() => sketchRef.current?.cancel()}>
                <X />
                {t('common.cancel')}
              </Button>
            </>
          ) : (
            <>
              <Button size="sm" className="shadow" onClick={startDrawing}>
                <PencilLine />
                {value ? t('boundary.drawMore') : t('boundary.draw')}
              </Button>
              {value && (
                <Button size="sm" variant="secondary" className="shadow" onClick={clear}>
                  <Eraser />
                  {t('boundary.clear')}
                </Button>
              )}
            </>
          )}
        </div>
      )}
      {editable && value && mode === 'idle' && (
        <p className="absolute bottom-8 left-3 rounded-md bg-background/95 px-3 py-1.5 text-xs text-muted-foreground shadow">
          {t('boundary.editHint')}
        </p>
      )}
    </div>
  )
}
