import { useRef, useState } from 'react'
import { Plus, ImagePlus, Trash2 } from 'lucide-react'
import { Modal, Confirm, Loading } from '../../components/ui'
import { useStore } from '../../context/StoreContext'
import useTitle from '../../hooks/useTitle'

export default function Categories() {
  useTitle('Categories | Admin')
  const s = useStore()
  const [ed, setEd] = useState(null)
  const [del, setDel] = useState(null)
  const inputs = useRef({})
  if (s.loading) return <Loading />
  const run = async fn => { try { await fn(); setEd(null); setDel(null) } catch (e) { s.notify(e.message) } }
  const save = () => { const v = ed.val.trim(); if (!v) return s.notify('Enter a category name'); run(() => ed.old ? s.renameCategory(ed.old, v) : s.addCategory(v)) }
  const details = s.categoryDetails || []
  return <>
    <div className="mb-5 flex items-center justify-between gap-3"><h1 className="text-2xl sm:text-3xl">Categories</h1><button className="btn btn-pri btn-sm" onClick={() => setEd({ old: null, val: '' })}><Plus size={15}/>Add category</button></div>
    <div className="grid gap-4 sm:grid-cols-2">
      {details.map(c => <article key={c.id} className="rounded-2xl bg-card p-4 shadow-sm">
        <div className="flex items-center gap-4">
          <div className="size-24 shrink-0 overflow-hidden rounded-full bg-beige ring-4 ring-white">{c.image_url ? <img src={c.image_url} alt={`${c.name} category`} className="size-full object-cover"/> : <div className="grid size-full place-items-center text-3xl text-coffee/50">✿</div>}</div>
          <div className="min-w-0 flex-1"><p className="truncate font-semibold">{c.name}</p><p className="text-xs text-ink/60">{c.product_count} products</p><div className="mt-3 flex flex-wrap gap-2"><button className="btn btn-out btn-sm" onClick={() => inputs.current[c.id]?.click()}><ImagePlus size={14}/>{c.image_url ? 'Change image' : 'Upload image'}</button>{c.image_url && <button className="btn btn-out btn-sm" onClick={() => run(() => s.removeCategoryImage(c.id))}><Trash2 size={14}/>Remove</button>}</div><input ref={el => { inputs.current[c.id] = el }} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={e => { const file=e.target.files?.[0]; if(file) run(() => s.uploadCategoryImage(c.id,file)); e.target.value='' }}/></div>
        </div>
        <div className="mt-4 flex justify-end gap-2 border-t border-beige pt-3"><button className="btn btn-out btn-sm" onClick={() => setEd({ old: c.name, val: c.name })}>Rename</button><button className="btn btn-out btn-sm" onClick={() => setDel(c.name)}>Delete</button></div>
      </article>)}
    </div>
    {ed && <Modal onClose={() => setEd(null)}><h3 className="text-xl">{ed.old ? 'Rename category' : 'Add category'}</h3><input className="input" autoFocus value={ed.val} onChange={e => setEd({ ...ed, val: e.target.value })} aria-label="Category name"/><div className="flex justify-end gap-3"><button className="btn btn-out btn-sm" onClick={() => setEd(null)}>Cancel</button><button className="btn btn-pri btn-sm" onClick={save}>Save category</button></div></Modal>}
    {del && <Confirm title={`Delete “${del}”?`} text="Categories with products can’t be deleted." yes="Delete category" onNo={() => setDel(null)} onYes={() => run(() => s.deleteCategory(del))}/>}
  </>
}
