import {useEffect} from 'react'
import {Outlet,useLocation} from 'react-router-dom'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'
import useScrollAnimations from '../hooks/useScrollAnimations'
export default function SiteLayout(){const{pathname,hash}=useLocation()
useScrollAnimations(pathname)
useEffect(()=>{if('scrollRestoration' in window.history){window.history.scrollRestoration='manual'}if(hash){setTimeout(()=>document.querySelector(hash)?.scrollIntoView({behavior:'smooth'}),60)}else window.scrollTo({top:0,left:0,behavior:'instant'})},[pathname,hash])
return <div className="flex min-h-screen flex-col"><Navbar/><main className="flex-1 overflow-x-clip"><Outlet/></main><Footer/></div>}
