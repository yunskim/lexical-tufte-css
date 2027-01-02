type Edit = {text:string; reason:string};
type Generate = (context:object,signal?:AbortSignal)=>Promise<Edit>;
interface Options {
 binary?:string;
 instructions?:string;
 fetcher?:typeof fetch;
 custom?:{label:string;connect:(signal?:AbortSignal)=>Promise<Generate>};
}
export declare function localCodex(options?:Pick<Options,'binary'|'instructions'>&{signal?:AbortSignal}):Promise<Generate>;
export declare function createAIProviders(options?:Options):{
 generator(token:string):Generate;
 request(action:string,data:object,signal?:AbortSignal):Promise<object>;
 close():void;
};
