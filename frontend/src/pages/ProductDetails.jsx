import {useState,useRef,useEffect} from 'react'
import {Link,useParams} from 'react-router-dom'
import {MessageCircle,ChevronLeft,ChevronRight} from 'lucide-react'
import Art from '../components/Art'
import ProductCard from '../components/ProductCard'
import {Heading,Loading} from '../components/ui'
import {useStore} from '../context/StoreContext'
import {inr,waLink} from '../utils/format'
import useTitle from '../hooks/useTitle'
const BG=[null,'#f3ece0','#e3e9da','#ece1d1'],LB=['Material','Size','Details','Care']
export default function ProductDetails(){const{id}=useParams(),{products,settings,loading}=useStore(),[i,setI]=useState(0),mainRef=useRef(null),thumbsRef=useRef(null),lock=useRef(false),timer=useRef(null),p=products.find(x=>String(x.id)===id)
useEffect(()=>{setI(0)},[id])
// Keep the active thumbnail visible by scrolling only the thumbnail strip (never the page).
useEffect(()=>{const strip=thumbsRef.current,btn=strip?.children[i];if(!btn)return;const sr=strip.getBoundingClientRect(),br=btn.getBoundingClientRect();if(br.left<sr.left)strip.scrollBy({left:br.left-sr.left,behavior:'smooth'});else if(br.right>sr.right)strip.scrollBy({left:br.right-sr.right,behavior:'smooth'})},[i])
useTitle(p?`${p.name} | ${settings.businessName}`:'Product',p?.description)
if(loading)return <Loading/>
if(!p)return <div className="wrap py-24 text-center"><h1 className="text-3xl">We couldn’t find that product</h1><Link to="/shop" className="btn btn-pri mt-6">Back to shop</Link></div>
const sold=p.status==='sold',rel=[...products.filter(x=>x.id!==p.id&&x.category===p.category),...products.filter(x=>x.id!==p.id&&x.category!==p.category)].slice(0,4)
const n=p.images?.length?p.images.length:4,to=k=>{const el=mainRef.current;if(!el)return;lock.current=true;clearTimeout(timer.current);timer.current=setTimeout(()=>{lock.current=false},700);setI(k);el.scrollTo({left:k*el.clientWidth,behavior:'smooth'})},go=d=>to((i+d+n)%n),onScroll=e=>{if(lock.current)return;const el=e.currentTarget,k=Math.round(el.scrollLeft/el.clientWidth);if(k!==i)setI(k)}
return <div className="wrap py-6 sm:py-10"><p className="mb-5 text-sm text-ink/60"><Link to="/" className="text-coffee">Home</Link> / <Link to="/shop" className="text-coffee">Shop</Link> / {p.name}</p>
<div className="grid gap-6 lg:grid-cols-2 lg:gap-12"><div><div className="relative overflow-hidden rounded-3xl"><div key={p.id} ref={mainRef} onScroll={onScroll} className="flex snap-x snap-mandatory overflow-x-auto scroll-smooth [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">{Array.from({length:n},(_,k)=><div key={k} className="w-full shrink-0 snap-center"><Art {...p.art} images={p.images} w={800} sizes="(min-width: 1024px) 560px, 100vw" eager={k===0} imageIndex={k} bg={BG[k]||p.art.bg} k={k} label={p.name} className={`aspect-square w-full ${sold?'saturate-50':''}`}/></div>)}</div>{n>1&&<>
{n>1&&<>
<button onClick={()=>go(-1)} aria-label="Previous image" className="absolute left-3 top-1/2 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full bg-black/10 text-white backdrop-blur-sm hover:bg-black/30"><ChevronLeft size={22} className="drop-shadow"/></button>
<button onClick={()=>go(1)} aria-label="Next image" className="absolute right-3 top-1/2 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full bg-black/10 text-white backdrop-blur-sm hover:bg-black/30"><ChevronRight size={22} className="drop-shadow"/></button>
</>}
</>}{sold&&<span className="absolute left-4 top-4 rounded-full bg-ink px-4 py-1 text-sm font-semibold text-white">SOLD</span>}</div>
<div ref={thumbsRef} className="mt-3 flex snap-x gap-2 overflow-x-auto pb-2">{(p.images?.length?p.images:[null,null,null,null]).map((_,k)=><button key={k} onClick={()=>to(k)} aria-label={`Image ${k+1}`} className={`w-[calc((100%-1.5rem)/4)] shrink-0 snap-start overflow-hidden rounded-xl border-2 ${i===k?'border-coffee':'border-transparent'}`}><Art {...p.art} images={p.images} w={160} imageIndex={k} bg={BG[k]||p.art.bg} k={k} className="aspect-square"/></button>)}</div></div>
<div><span className="tag">{p.category}</span><h1 className="mt-3 text-3xl sm:text-4xl">{p.name}</h1>
<p className="mt-2 flex flex-wrap items-center gap-3"><span className="font-serif text-3xl font-semibold text-coffee">{inr(p.price)}</span><span className={`rounded-full bg-beige px-3 py-0.5 text-xs font-medium ${sold?'text-[#a6544a]':'text-sage'}`}>{sold?'Sold – ask for a remake':'Available'}</span></p>
<p className="mt-3 text-ink/70">{p.description} Each piece is crocheted by hand, so small variations make yours unique.</p>
<dl className="my-5 text-sm">{p.specs.map((s,n)=><div key={n} className="flex gap-4 border-b border-beige py-2.5"><dt className="w-2/5 text-ink/60">{LB[n]}</dt><dd>{s}</dd></div>)}</dl>
<a href={waLink(p,settings.whatsapp)} target="_blank" rel="noopener noreferrer" className="btn btn-wa sticky bottom-3 w-full py-3.5 shadow-lg lg:static lg:shadow-none"><MessageCircle size={18}/>{sold?'Ask for another one on WhatsApp':'Enquire on WhatsApp'}</a>
<p className="mt-3 text-xs text-ink/60">No cart or online payment. Chat with us, confirm the details, then pay as agreed.</p></div></div>
<section className="py-14"><Heading>You may also love</Heading><div className="grid-p">{rel.map(x=><ProductCard key={x.id} p={x}/>)}</div></section></div>}