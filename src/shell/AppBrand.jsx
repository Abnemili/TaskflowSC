import BrandMark from '../components/BrandMark';

export default function AppBrand() {
  return <a className="brand" href="#/home" aria-label="TaskFlow home"><span className="brand-icon"><BrandMark /></span><span>taskflow<span className="brand-dot">.</span></span></a>;
}
