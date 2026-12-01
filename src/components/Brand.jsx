import BrandMark from './BrandMark';

export default function Brand() {
  return <a className="brand" href="/" aria-label="TaskFlow home">
    <span className="brand-icon"><BrandMark /></span>
    taskflow<span className="brand-dot">.</span>
  </a>;
}
