import {lazy,Suspense} from 'react'
import {Routes,Route,Link,useLocation,useNavigationType} from 'react-router-dom'
import {Defs} from './components/Art'
import SiteLayout from './layouts/SiteLayout'
import useTitle from './hooks/useTitle'
const AdminLayout=lazy(()=>import('./layouts/AdminLayout'))
import Home from './pages/Home'
import Shop from './pages/Shop'
import ProductDetails from './pages/ProductDetails'
const Login=lazy(()=>import('./pages/admin/Login'))
const Dashboard=lazy(()=>import('./pages/admin/Dashboard'))
const Products=lazy(()=>import('./pages/admin/Products'))
const Categories=lazy(()=>import('./pages/admin/Categories'))
const Settings=lazy(()=>import('./pages/admin/Settings'))
// Fades and slides each page in when you move between pages.
// Back/forward (POP) must switch instantly, with no fade, so no blank frame shows.
const Page=({children})=>{const{pathname}=useLocation(),type=useNavigationType();return <div key={pathname} className={type==='POP'?undefined:'page-enter'}>{children}</div>}
const NotFound=()=>{useTitle('Page not found | Crochet By Balki');return <div className="wrap py-24 text-center"><h1 className="text-4xl">Page not found</h1><p className="mt-3 text-ink/60">That page doesn’t exist.</p><Link to="/" className="btn btn-pri mt-6">Back to home</Link></div>}
export default function App(){return <><Defs/><Suspense fallback={null}><Routes>
<Route element={<SiteLayout/>}><Route index element={<Page><Home/></Page>}/><Route path="shop" element={<Page><Shop/></Page>}/><Route path="product/:id" element={<Page><ProductDetails/></Page>}/><Route path="*" element={<Page><NotFound/></Page>}/></Route>
<Route path="admin/login" element={<Page><Login/></Page>}/>
<Route path="admin" element={<AdminLayout/>}><Route index element={<Page><Dashboard/></Page>}/><Route path="products" element={<Page><Products/></Page>}/><Route path="categories" element={<Page><Categories/></Page>}/><Route path="settings" element={<Page><Settings/></Page>}/></Route>
</Routes></Suspense></>}