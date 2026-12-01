import mongoose, { Schema } from 'mongoose';
import { newId, plain, escapeRegex } from './_helpers';
export interface ICompany{id:string;user_id:string;company_name:string;logo:string;website:string;description:string;location:string;size:string;industry:string;created_at:string;}
const schema=new Schema({id:{type:String,default:newId,unique:true,index:true},user_id:{type:String,required:true,unique:true,index:true},company_name:{type:String,required:true},logo:{type:String,default:''},website:{type:String,default:''},description:{type:String,default:''},location:{type:String,default:''},size:{type:String,default:''},industry:{type:String,default:''},created_at:{type:String,default:()=>new Date().toISOString()}},{versionKey:false});
const Company=mongoose.models.TvCompany||mongoose.model('TvCompany',schema,'companies');
export const CompanyModel={
 async findById(id:string):Promise<ICompany|undefined>{const d=await Company.findOne({id}).lean();return d?plain<ICompany>(d):undefined;},
 async findByUserId(userId:string):Promise<ICompany|undefined>{const d=await Company.findOne({user_id:userId}).lean();return d?plain<ICompany>(d):undefined;},
 async create(data:{user_id:string;company_name:string;industry?:string;location?:string}):Promise<ICompany>{const d=await Company.create({id:newId(),...data});return plain<ICompany>(d);},
 async update(userId:string,data:Partial<ICompany>):Promise<ICompany|undefined>{const update:any={};for(const k of ['company_name','logo','website','description','location','size','industry'])if((data as any)[k]!==undefined)update[k]=(data as any)[k];if(Object.keys(update).length)await Company.updateOne({user_id:userId},{$set:update});return this.findByUserId(userId);},
 async updateLogo(userId:string,url:string):Promise<void>{await Company.updateOne({user_id:userId},{$set:{logo:url}});},
 async findAll(p:{page:number;limit:number;search?:string}):Promise<{companies:ICompany[];total:number}>{const f:any={};if(p.search){const re={$regex:escapeRegex(p.search),$options:'i'};f.$or=[{company_name:re},{industry:re},{location:re}];}const [docs,total]=await Promise.all([Company.find(f).sort({created_at:-1}).skip((p.page-1)*p.limit).limit(p.limit).lean(),Company.countDocuments(f)]);return {companies:docs.map((d:any)=>plain<ICompany>(d)),total};},
 async count():Promise<number>{return Company.countDocuments();}
};
