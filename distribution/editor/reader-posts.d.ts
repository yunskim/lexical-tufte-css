export interface ReaderPostsOptions {
 current: string | null;
 load(signal: AbortSignal): Promise<readonly {id:string; title:string}[]>;
 href(id:string): string;
 beforeNavigate?(): void;
}
export function mountReaderPosts(nav:HTMLElement, options:ReaderPostsOptions):()=>void;
