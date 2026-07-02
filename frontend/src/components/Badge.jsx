import { labelOf } from '../utils/labels.js';

const normalize = (value = '') => value.toString().toLowerCase().replace(/\s+/g, '-');

export default function Badge({ children, type = 'neutral' }) {
  const rawValue = children || type;
  return <span className={`badge badge-${normalize(type || rawValue)}`}>{labelOf(rawValue)}</span>;
}
