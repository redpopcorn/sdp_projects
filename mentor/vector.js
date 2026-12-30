function vectorSearch(model) {
  const {dim,vocab}=model
  const bytes=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0)).buffer
  const scales=new Float32Array(bytes(model.scales))
  const projection=new Int8Array(bytes(model.projection))
  const docs=new Int8Array(bytes(model.documents))
  const lookup=new Map(vocab.map((v,i)=>[v,i]))
  const norms=new Float32Array(docs.length/dim)
  for(let i=0;i<norms.length;i++){
    let sum=0
    for(let j=i*dim;j<(i+1)*dim;j++)sum+=docs[j]*docs[j]
    norms[i]=Math.sqrt(sum)||1
  }
  return text=>{
    const query=new Float32Array(dim)
    for(const word of new Set(text.toLowerCase().match(/[a-z0-9]{2,}/g)||[])){
      const i=lookup.get(word)
      if(i===undefined)continue
      for(let k=0;k<dim;k++)query[k]+=projection[i*dim+k]*scales[i]
    }
    const norm=Math.hypot(...query)
    const scores=new Float32Array(norms.length)
    if(!norm)return scores
    for(let i=0;i<norms.length;i++){
      let dot=0
      for(let k=0;k<dim;k++)dot+=query[k]*docs[i*dim+k]
      scores[i]=dot/(norm*norms[i])
    }
    return scores
  }
}
if(typeof module!=='undefined')module.exports=vectorSearch
