import express from 'express';
import OpenAI from 'openai';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const app=express(); const PORT=Number(process.env.PORT||10000); const root=path.dirname(fileURLToPath(import.meta.url));
app.use(express.json({limit:'100kb'}));
app.get('/api/health',(_req,res)=>res.json({ok:true,service:'Animate AI'}));
app.post('/api/chat',async(req,res)=>{try{
 if(!process.env.OPENAI_API_KEY)return res.status(503).json({error:'OpenAI key not configured on server.'});
 const message=req.body?.message; const history=Array.isArray(req.body?.history)?req.body.history.slice(-12):[];
 if(typeof message!=='string'||!message.trim())return res.status(400).json({error:'Message required.'});
 const input=history.filter(x=>x&&['user','assistant'].includes(x.role)&&typeof x.content==='string').map(x=>({role:x.role,content:x.content.slice(0,4000)}));
 input.push({role:'user',content:message.slice(0,4000)});
 const client=new OpenAI({apiKey:process.env.OPENAI_API_KEY});
 const result=await client.responses.create({model:process.env.OPENAI_MODEL||'gpt-4.1-mini',instructions:'You are Animate AI, a friendly creative assistant in an animation workspace. Help users brainstorm, write, explain, and craft animation prompts. Do not claim to generate animations unless a generation service is connected.',input});
 res.json({reply:result.output_text||'No response text returned.'});
 }catch(err){console.error('OpenAI error:',err?.message||err);res.status(500).json({error:'AI request failed. Check Render logs and OpenAI API billing/key settings.'});}});
app.use(express.static(path.join(root,'dist')));
app.get('*',(req,res)=>req.path.startsWith('/api/')?res.status(404).json({error:'API not found'}):res.sendFile(path.join(root,'dist','index.html')));
app.listen(PORT,'0.0.0.0',()=>console.log(`Animate AI listening on ${PORT}`));
  
