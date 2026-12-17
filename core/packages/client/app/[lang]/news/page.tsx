import posts from '../regulation/_data/posts-index.json';
import NewsClient from './NewsClient';

export default function NewsPage() {
  return <NewsClient archive={posts.slice(0, 12)} />;
}
