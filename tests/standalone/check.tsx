import {TufteEditor,createDocument} from '@yunskim/lexical-tufte-editor'; const a=<TufteEditor value={createDocument()} onChange={v=>console.log(v.title)}/>;
