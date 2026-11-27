'use client'
import { useState, useRef, useCallback } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Icon } from '@iconify/react'
import Image from 'next/image'
import {
  TEMPLATE_HEADERS,
  parseBulkCsv,
  buildRow,
  toUpdatePayload,
  slugify,
  type CsvRow,
  type BuiltRow,
} from '@/lib/bulkImport'
import { categoryLabel } from '@/lib/propertyCategories'

interface PreviewRow {
  csv: CsvRow
  built: BuiltRow
  imageFiles: File[]          // device-uploaded images for this row
  imagePreviewUrls: string[]  // local object URLs for preview
}

interface UploadResult {
  name: string
  status: 'success' | 'warning' | 'error' | 'skipped'
  message?: string
}

const CHUNK = 40

function downloadTemplate() {
  const sample = [
    'Purva', 'Northen Lights', '25 Acres', 'APARTMENT', '8', '2B+G+30/31', '2BHK, 3BHK, 4BHK',
    '1200 - 4500 Sqft', '2031', '₹1.4 Cr onwards', 'KIADB Aerospace Park, Bangalore',
    'https://drive.google.com/file/d/YOUR_FILE_ID/view',
    'https://example.com/photo-1.jpg, https://example.com/photo-2.jpg',
    'PRM/KA/RERA/1251/309/PR/120326/008523',
  ]
  const q = (v: string) => `"${v.replace(/"/g, '""')}"`
  const csv = '\uFEFF' + TEMPLATE_HEADERS.map(q).join(',') + '\n' + sample.map(q).join(',') + '\n'
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a'); a.href = url; a.download = 'bangalore-realtors-template.csv'; a.click()
  URL.revokeObjectURL(url)
}

/** Thumbnail that tells you straight away if an image URL does not load. */
function UrlThumb({ src }: { src: string }) {
  const [failed, setFailed] = useState(false)
  return (
    <div className={`relative w-20 h-16 rounded-lg overflow-hidden border flex-shrink-0 ${failed ? 'border-red-300 bg-red-50' : 'border-gray-200'}`}>
      {failed ? (
        <div className="w-full h-full flex items-center justify-center text-[10px] text-red-600 text-center px-1 leading-tight">Won&apos;t load</div>
      ) : (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt="" loading="lazy" referrerPolicy="no-referrer" onError={() => setFailed(true)} className="w-full h-full object-cover" />
      )}
      <div className="absolute bottom-0 left-0 right-0 bg-black/50 text-white text-xs text-center py-0.5">URL</div>
    </div>
  )
}

export default function BulkUploadPage() {
  const [step, setStep] = useState<'upload' | 'preview' | 'uploading' | 'done'>('upload')
  const [rows, setRows] = useState<PreviewRow[]>([])
  const [results, setResults] = useState<UploadResult[]>([])
  const [progress, setProgress] = useState(0)
  const [progressLabel, setProgressLabel] = useState('')
  const [isDragging, setIsDragging] = useState(false)
  const [parseError, setParseError] = useState('')
  const [parseNote, setParseNote] = useState('')
  const [visibleCount, setVisibleCount] = useState(25)
  const [skipOtherCities, setSkipOtherCities] = useState(true)
  const [hideSoldOut, setHideSoldOut] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)
  const supabase = createClient()

  const processFile = (file: File) => {
    setParseError(''); setParseNote('')
    const reader = new FileReader()
    reader.onload = ev => {
      try {
        const text = ev.target?.result as string
        const parsed = parseBulkCsv(text)
        if (parsed.rows.length === 0) { setParseError('No data rows found. The first row must be the column headings.'); return }
        if (parsed.missing.includes('PROJECT NAME')) {
          setParseError(`Could not find the PROJECT NAME column. Columns must be: ${TEMPLATE_HEADERS.join(', ')}. Download the template to see the exact format.`)
          return
        }
        const notes: string[] = []
        if (parsed.missing.length) notes.push(`Columns not in your file (left empty): ${parsed.missing.join(', ')}.`)
        if (parsed.ignored.length) notes.push(`Ignored columns: ${parsed.ignored.join(', ')}.`)
        setParseNote(notes.join(' '))
        setRows(parsed.rows.map(csv => ({ csv, built: buildRow(csv), imageFiles: [], imagePreviewUrls: [] })))
        setVisibleCount(25)
        setStep('preview')
      } catch (e) {
        setParseError(`Failed to read the file: ${e instanceof Error ? e.message : 'unknown error'}`)
      }
    }
    reader.readAsText(file, 'utf-8')
  }

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]; if (file) processFile(file)
  }
  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault(); setIsDragging(false)
    const file = e.dataTransfer.files[0]
    if (file && file.name.toLowerCase().endsWith('.csv')) processFile(file)
    else setParseError('Please drop a .csv file (in Excel: Save As → CSV UTF-8).')
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const handleRowImages = (rowIdx: number, files: FileList | null) => {
    if (!files) return
    const fileArr = Array.from(files)
    const previewUrls = fileArr.map(f => URL.createObjectURL(f))
    setRows(prev => prev.map((r, i) => i === rowIdx
      ? { ...r, imageFiles: [...r.imageFiles, ...fileArr], imagePreviewUrls: [...r.imagePreviewUrls, ...previewUrls] }
      : r))
  }

  const removeRowImage = (rowIdx: number, imgIdx: number) => {
    setRows(prev => prev.map((r, i) => {
      if (i !== rowIdx) return r
      URL.revokeObjectURL(r.imagePreviewUrls[imgIdx])
      return {
        ...r,
        imageFiles: r.imageFiles.filter((_, j) => j !== imgIdx),
        imagePreviewUrls: r.imagePreviewUrls.filter((_, j) => j !== imgIdx),
      }
    }))
  }

  const uploadDeviceImages = async (files: File[]): Promise<{ urls: string[]; failed: number }> => {
    const urls: string[] = []
    let failed = 0
    for (const file of files) {
      const ext = file.name.split('.').pop()
      const path = `${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`
      const { error } = await supabase.storage.from('property-images').upload(path, file)
      if (error) { failed++; continue }
      const { data } = supabase.storage.from('property-images').getPublicUrl(path)
      urls.push(data.publicUrl)
    }
    return { urls, failed }
  }

  const handleUpload = async () => {
    setStep('uploading'); setProgress(0)
    const res: UploadResult[] = []
    const opts = { hideSoldOut }

    // ── 1. decide what to import, build payloads, upload device images ──
    interface Prepared { name: string; slug: string; built: BuiltRow; images: string[]; notes: string[] }
    const prepared: Prepared[] = []
    const usedSlugs = new Set<string>()

    for (let i = 0; i < rows.length; i++) {
      const r = rows[i]
      const built = buildRow(r.csv, opts)
      const label = built.name || `Row ${i + 2}`
      if (!built.name) { res.push({ name: label, status: 'skipped', message: 'No project name' }); continue }
      if (skipOtherCities && built.city !== 'Bangalore') {
        res.push({ name: label, status: 'skipped', message: `Outside Bangalore (${built.city})` }); continue
      }

      // make slugs unique inside this file
      let slug = built.slug || slugify(built.name)
      if (usedSlugs.has(slug)) {
        let n = 2; while (usedSlugs.has(`${slug}-${n}`)) n++
        slug = `${slug}-${n}`
      }
      usedSlugs.add(slug)

      const notes: string[] = []
      if (slug !== built.slug) notes.push(`duplicate name in file, slug set to ${slug}`)
      setProgressLabel(r.imageFiles.length ? `Uploading images: ${built.name}` : `Reading: ${built.name}`)
      const device = await uploadDeviceImages(r.imageFiles)
      if (device.failed) notes.push(`${device.failed} device image(s) failed to upload to storage`)

      const images = [...device.urls, ...built.images]
      built.insertPayload.slug = slug
      built.insertPayload.cover_image_url = images[0] ?? null
      prepared.push({ name: built.name, slug, built, images, notes })
    }

    // ── 2. which slugs already exist? ──
    const existing = new Map<string, string>() // slug -> id
    for (let i = 0; i < prepared.length; i += 100) {
      const slugs = prepared.slice(i, i + 100).map(p => p.slug)
      const { data, error } = await supabase.from('properties').select('id, slug').in('slug', slugs)
      if (error) {
        res.push({ name: 'Checking existing properties', status: 'error', message: error.message })
        setResults(res); setProgressLabel(''); setStep('done'); return
      }
      (data as { id: string; slug: string }[] | null)?.forEach(d => existing.set(d.slug, d.id))
    }

    const saveImages = async (propertyId: string, images: string[], replace: boolean): Promise<string | null> => {
      if (!images.length) return null
      if (replace) {
        const { error: delErr } = await supabase.from('property_images').delete().eq('property_id', propertyId)
        if (delErr) return `could not replace gallery images: ${delErr.message}`
      }
      const { error } = await supabase.from('property_images').insert(
        images.map((url, order) => ({ property_id: propertyId, url, sort_order: order }))
      )
      return error ? `property saved but gallery images failed: ${error.message}` : null
    }

    const finish = (p: Prepared, created: boolean, imageErr: string | null) => {
      const notes = [created ? 'created' : 'updated existing', ...p.notes, ...(imageErr ? [imageErr] : [])]
      res.push({ name: p.name, status: imageErr || p.notes.length ? 'warning' : 'success', message: notes.join(' · ') })
    }

    let done = res.length
    const total = rows.length
    const tick = (n: number) => { done += n; setProgress(Math.min(100, Math.round((done / total) * 100))) }
    tick(0)

    // ── 3a. update properties that already exist (only columns present in the CSV) ──
    for (const p of prepared.filter(p => existing.has(p.slug))) {
      setProgressLabel(`Updating: ${p.name}`)
      const id = existing.get(p.slug)!
      const { error } = await supabase.from('properties').update(toUpdatePayload(p.built, opts)).eq('id', id)
      if (error) res.push({ name: p.name, status: 'error', message: error.message })
      else finish(p, false, await saveImages(id, p.images, true))
      tick(1)
    }

    // ── 3b. insert new properties in chunks; if a chunk fails, retry row by row to find the culprit ──
    const fresh = prepared.filter(p => !existing.has(p.slug))
    for (let i = 0; i < fresh.length; i += CHUNK) {
      const chunk = fresh.slice(i, i + CHUNK)
      setProgressLabel(`Importing ${i + 1}–${Math.min(i + CHUNK, fresh.length)} of ${fresh.length} new properties`)
      const { data, error } = await supabase.from('properties')
        .insert(chunk.map(p => p.built.insertPayload)).select('id, slug')

      const saved: { p: Prepared; id: string }[] = []
      if (!error && data) {
        const idBySlug = new Map<string, string>(
          (data as { id: string; slug: string }[]).map(d => [d.slug, d.id] as [string, string])
        )
        chunk.forEach(p => {
          const id = idBySlug.get(p.slug)
          if (id) saved.push({ p, id })
          else res.push({ name: p.name, status: 'error', message: 'Database did not return an id for this row' })
        })
      } else {
        for (const p of chunk) {
          const one = await supabase.from('properties').insert(p.built.insertPayload).select('id').single()
          if (one.error) res.push({ name: p.name, status: 'error', message: one.error.message })
          else saved.push({ p, id: one.data.id })
        }
      }

      // one request for the whole chunk's gallery images
      const imgRows = saved.flatMap(({ p, id }) => p.images.map((url, order) => ({ property_id: id, url, sort_order: order })))
      let chunkImgErr: string | null = null
      if (imgRows.length) {
        const { error: imgErr } = await supabase.from('property_images').insert(imgRows)
        if (imgErr) chunkImgErr = `property saved but gallery images failed: ${imgErr.message}`
      }
      saved.forEach(({ p }) => finish(p, true, p.images.length ? chunkImgErr : null))
      tick(chunk.length)
    }

    setResults(res)
    setProgress(100)
    setProgressLabel('')
    setStep('done')
  }

  const reset = () => {
    rows.forEach(r => r.imagePreviewUrls.forEach(u => URL.revokeObjectURL(u)))
    setStep('upload'); setRows([]); setResults([])
    setProgress(0); setParseError(''); setParseNote('')
    if (fileRef.current) fileRef.current.value = ''
  }

  const success = results.filter(r => r.status === 'success').length
  const warnings = results.filter(r => r.status === 'warning').length
  const errors = results.filter(r => r.status === 'error').length
  const skipped = results.filter(r => r.status === 'skipped').length

  const outside = rows.filter(r => r.built.city !== 'Bangalore').length
  const soldOutCount = rows.filter(r => r.built.soldOut).length
  const noImage = rows.filter(r => r.built.images.length === 0 && r.imageFiles.length === 0).length
  const willImport = rows.length - (skipOtherCities ? outside : 0)

  return (
    <div className="p-8 max-w-5xl">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900">Bulk Upload Properties</h1>
        <p className="text-gray-500 text-sm mt-1">Upload a CSV — images can be direct image URLs, Google Drive links, or uploaded from your device.</p>
      </div>

      {/* Steps */}
      <div className="flex items-center gap-2 mb-8">
        {['Upload CSV', 'Review & Images', 'Import'].map((label, i) => {
          const currentIdx = ['upload', 'preview', 'uploading', 'done'].indexOf(step)
          const done = currentIdx > i
          const active = currentIdx === i || (i === 2 && step === 'uploading')
          return (
            <div key={label} className="flex items-center gap-2">
              <div className={`flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium transition ${active ? 'bg-primary text-white' : done ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-400'}`}>
                {done ? <Icon icon="ph:check" className="text-sm" /> : <span className="w-4 h-4 flex items-center justify-center text-xs">{i + 1}</span>}
                {label}
              </div>
              {i < 2 && <Icon icon="ph:caret-right" className="text-gray-300" />}
            </div>
          )
        })}
      </div>

      {/* ── STEP 1: Upload ── */}
      {step === 'upload' && (
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-8">
          <div className="flex justify-between items-start mb-6">
            <div>
              <h2 className="font-semibold text-gray-900">Upload your CSV file</h2>
              <p className="text-sm text-gray-500 mt-1">Save from Excel as “CSV UTF-8”. Column names are matched ignoring case and spacing.</p>
            </div>
            <button onClick={downloadTemplate} className="flex items-center gap-2 px-4 py-2 border border-gray-200 rounded-xl text-sm font-medium text-gray-600 hover:bg-gray-50 transition">
              <Icon icon="ph:download-simple" className="text-primary" /> Download Template
            </button>
          </div>

          <div className="bg-blue-50 rounded-xl p-4 mb-6">
            <p className="text-xs font-semibold text-blue-700 mb-2">CSV columns:</p>
            <div className="flex flex-wrap gap-1.5">
              {TEMPLATE_HEADERS.map(col => (
                <span key={col} className="text-xs font-mono bg-blue-100 text-blue-700 px-2 py-0.5 rounded">{col}</span>
              ))}
            </div>
            <ul className="text-xs text-blue-600 mt-3 space-y-1 list-disc pl-4">
              <li>Extra columns (e.g. Timestamp) are ignored. Only PROJECT NAME is mandatory.</li>
              <li>IMAGES: one or more image URLs separated by commas. Google Drive files must be shared as “Anyone with the link”.</li>
              <li>Re-uploading a project with the same name <b>updates</b> it and keeps its description, pros/cons, amenities and featured flag.</li>
            </ul>
          </div>

          <div
            onDragOver={e => { e.preventDefault(); setIsDragging(true) }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
            onClick={() => fileRef.current?.click()}
            className={`border-2 border-dashed rounded-2xl p-12 text-center cursor-pointer transition ${isDragging ? 'border-primary bg-primary/5' : 'border-gray-200 hover:border-primary/50 hover:bg-gray-50'}`}
          >
            <Icon icon="ph:file-csv" className={`text-5xl mx-auto mb-3 ${isDragging ? 'text-primary' : 'text-gray-300'}`} />
            <p className="font-medium text-gray-700">Drop your CSV here or click to browse</p>
            <p className="text-sm text-gray-400 mt-1">.csv files only</p>
          </div>
          <input ref={fileRef} type="file" accept=".csv,text/csv" className="hidden" onChange={handleFileChange} />
          {parseError && (
            <div className="mt-4 bg-red-50 text-red-600 px-4 py-3 rounded-xl text-sm flex items-start gap-2">
              <Icon icon="ph:warning-circle" className="mt-0.5 flex-shrink-0" /> <span>{parseError}</span>
            </div>
          )}
        </div>
      )}

      {/* ── STEP 2: Preview ── */}
      {step === 'preview' && (
        <div className="flex flex-col gap-4">
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
            <div className="flex items-center justify-between gap-4 flex-wrap">
              <div>
                <p className="font-semibold text-gray-900">{rows.length} rows read · {willImport} will be imported</p>
                <p className="text-sm text-gray-500">Check the preview below. Images marked “Won&apos;t load” cannot be shown on the site either.</p>
              </div>
              <div className="flex gap-3">
                <button onClick={reset} className="px-4 py-2 border border-gray-200 rounded-xl text-sm text-gray-600 hover:bg-gray-50 transition">← Back</button>
                <button onClick={handleUpload} disabled={willImport === 0} className="flex items-center gap-2 px-6 py-2 bg-primary text-white rounded-xl text-sm font-medium hover:bg-primary/90 transition disabled:opacity-50">
                  <Icon icon="ph:upload-simple" /> Import {willImport} Properties
                </button>
              </div>
            </div>

            <div className="flex flex-wrap gap-x-6 gap-y-2 mt-4 pt-4 border-t border-gray-100">
              <label className="flex items-center gap-2 text-sm text-gray-700 cursor-pointer">
                <input type="checkbox" className="accent-primary" checked={skipOtherCities} onChange={e => setSkipOtherCities(e.target.checked)} />
                Skip projects outside Bangalore <span className="text-gray-400">({outside} in this file)</span>
              </label>
              <label className="flex items-center gap-2 text-sm text-gray-700 cursor-pointer">
                <input type="checkbox" className="accent-primary" checked={hideSoldOut} onChange={e => setHideSoldOut(e.target.checked)} />
                Import sold-out projects as hidden (inactive) <span className="text-gray-400">({soldOutCount} in this file)</span>
              </label>
            </div>
            {parseNote && <p className="text-xs text-gray-500 mt-3">{parseNote}</p>}
            {noImage > 0 && <p className="text-xs text-orange-600 mt-2">{noImage} row(s) have no image — add one from your device below or leave them blank.</p>}
          </div>

          {rows.slice(0, visibleCount).map((row, rowIdx) => {
            const b = row.built
            const p = b.insertPayload as Record<string, unknown>
            const totalImages = b.images.length + row.imagePreviewUrls.length
            const outsideCity = skipOtherCities && b.city !== 'Bangalore'
            return (
              <div key={rowIdx} className={`bg-white rounded-2xl border shadow-sm p-5 ${outsideCity ? 'border-gray-100 opacity-50' : 'border-gray-100'}`}>
                <div className="flex items-start justify-between mb-4 gap-4">
                  <div className="min-w-0">
                    <p className="font-semibold text-gray-900">{b.name || <span className="text-red-500">(no project name)</span>}</p>
                    <p className="text-sm text-gray-500">{row.csv['BUILDER NAME']} · {row.csv['LOCATION']} · {String(p.price_label ?? 'Price on request')}</p>
                    <div className="flex gap-2 mt-1.5 flex-wrap">
                      <span className="text-xs bg-primary/10 text-primary px-2 py-0.5 rounded">{categoryLabel(String(p.category))}</span>
                      {p.possession_status ? <span className="text-xs bg-blue-50 text-blue-700 px-2 py-0.5 rounded">{String(p.possession_status)}</span> : null}
                      {b.city !== 'Bangalore' && <span className="text-xs bg-orange-50 text-orange-700 px-2 py-0.5 rounded">{b.city}</span>}
                      {b.soldOut && <span className="text-xs bg-red-50 text-red-600 px-2 py-0.5 rounded">Sold out</span>}
                      {(p.configuration as string[]).map(c => (
                        <span key={c} className="text-xs bg-gray-100 px-2 py-0.5 rounded">{c}</span>
                      ))}
                    </div>
                  </div>
                  <span className="text-xs text-gray-400 flex-shrink-0">{totalImages} image{totalImages !== 1 ? 's' : ''}</span>
                </div>

                <div className="flex flex-wrap gap-2 mb-3">
                  {b.images.slice(0, 6).map((url, idx) => <UrlThumb key={`u-${idx}`} src={url} />)}
                  {b.images.length > 6 && <span className="text-xs text-gray-400 self-center">+{b.images.length - 6} more</span>}
                  {row.imagePreviewUrls.map((url, imgIdx) => (
                    <div key={`device-${imgIdx}`} className="relative w-20 h-16 rounded-lg overflow-hidden border border-primary/40 flex-shrink-0 group">
                      <Image src={url} alt="" fill className="object-cover" unoptimized />
                      <button type="button" onClick={() => removeRowImage(rowIdx, imgIdx)} className="absolute top-0.5 right-0.5 w-5 h-5 bg-red-500 text-white rounded-full text-xs items-center justify-center hidden group-hover:flex">×</button>
                      <div className="absolute bottom-0 left-0 right-0 bg-primary/70 text-white text-xs text-center py-0.5">Device</div>
                    </div>
                  ))}
                  <label className="w-20 h-16 rounded-lg border-2 border-dashed border-gray-200 hover:border-primary/50 flex flex-col items-center justify-center cursor-pointer transition flex-shrink-0">
                    <Icon icon="ph:plus" className="text-gray-400 text-lg" />
                    <span className="text-xs text-gray-400">Add</span>
                    <input type="file" accept="image/*" multiple className="hidden" onChange={e => handleRowImages(rowIdx, e.target.files)} />
                  </label>
                </div>

                {b.warnings.filter(w => !w.startsWith('Outside')).map(w => (
                  <p key={w} className="text-xs text-orange-500 flex items-center gap-1"><Icon icon="ph:warning" /> {w}</p>
                ))}
              </div>
            )
          })}

          {visibleCount < rows.length && (
            <button onClick={() => setVisibleCount(v => v + 50)} className="self-center px-5 py-2.5 border border-gray-200 rounded-xl text-sm font-medium text-gray-600 hover:bg-gray-50 transition">
              Show more ({rows.length - visibleCount} not shown — they will still be imported)
            </button>
          )}
        </div>
      )}

      {/* ── STEP 3: Uploading ── */}
      {step === 'uploading' && (
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-12 text-center">
          <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-5">
            <Icon icon="ph:circle-notch" className="text-primary text-3xl animate-spin" />
          </div>
          <p className="font-semibold text-gray-900 text-lg mb-1">Importing properties...</p>
          {progressLabel && <p className="text-gray-400 text-sm mb-4">{progressLabel}</p>}
          <p className="text-primary font-bold text-2xl mb-4">{progress}%</p>
          <div className="w-full bg-gray-100 rounded-full h-2.5 max-w-sm mx-auto">
            <div className="bg-primary h-2.5 rounded-full transition-all duration-300" style={{ width: `${progress}%` }} />
          </div>
        </div>
      )}

      {/* ── STEP 4: Done ── */}
      {step === 'done' && (
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-8">
          <div className="text-center mb-6">
            <div className="w-16 h-16 bg-green-50 rounded-full flex items-center justify-center mx-auto mb-4">
              <Icon icon="ph:check-circle" className="text-green-500 text-4xl" />
            </div>
            <h2 className="text-xl font-bold text-gray-900">Import Complete</h2>
            <div className="flex justify-center gap-8 mt-4">
              <div><p className="text-3xl font-bold text-green-600">{success}</p><p className="text-xs text-gray-500">Imported</p></div>
              <div><p className="text-3xl font-bold text-amber-500">{warnings}</p><p className="text-xs text-gray-500">With notes</p></div>
              <div><p className="text-3xl font-bold text-red-500">{errors}</p><p className="text-xs text-gray-500">Failed</p></div>
              <div><p className="text-3xl font-bold text-gray-400">{skipped}</p><p className="text-xs text-gray-500">Skipped</p></div>
            </div>
            <p className="text-xs text-gray-400 mt-4">The public site refreshes its cache every 60 seconds, so new listings can take about a minute to appear.</p>
          </div>
          <div className="flex flex-col gap-2 max-h-96 overflow-y-auto mb-6">
            {[...results].sort((a, b) => ['error', 'warning', 'skipped', 'success'].indexOf(a.status) - ['error', 'warning', 'skipped', 'success'].indexOf(b.status)).map((r, i) => (
              <div key={i} className={`flex items-start gap-3 px-4 py-2.5 rounded-xl text-sm ${r.status === 'success' ? 'bg-green-50 text-green-800' : r.status === 'warning' ? 'bg-amber-50 text-amber-800' : r.status === 'error' ? 'bg-red-50 text-red-700' : 'bg-gray-50 text-gray-500'}`}>
                <Icon icon={r.status === 'success' ? 'ph:check-circle-fill' : r.status === 'warning' ? 'ph:warning-fill' : r.status === 'error' ? 'ph:x-circle-fill' : 'ph:minus-circle'} className="flex-shrink-0 mt-0.5" />
                <span className="font-medium flex-1 min-w-0 break-words">{r.name}</span>
                {r.message && <span className="text-xs opacity-80 max-w-md break-words text-right">{r.message}</span>}
              </div>
            ))}
          </div>
          <div className="flex gap-3 justify-center">
            <button onClick={reset} className="px-5 py-2.5 border border-gray-200 rounded-xl text-sm font-medium text-gray-600 hover:bg-gray-50 transition">Upload Another File</button>
            <a href="/admin/properties" className="px-5 py-2.5 bg-primary text-white rounded-xl text-sm font-medium hover:bg-primary/90 transition">View All Properties →</a>
          </div>
        </div>
      )}
    </div>
  )
}
