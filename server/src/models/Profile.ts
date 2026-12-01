import mongoose, { Schema } from 'mongoose';
import { newId, plain } from './_helpers';
export interface IProfile { id:string; user_id:string; full_name:string; phone:string; avatar:string; cv_url:string; bio:string; skills:any; experience:any; location:string; }
const schema=new Schema({id:{type:String,default:newId,unique:true,index:true},user_id:{type:String,required:true,unique:true,index:true},full_name:{type:String,default:''},phone:{type:String,default:''},avatar:{type:String,default:''},cv_url:{type:String,default:''},bio:{type:String,default:''},skills:{type:Schema.Types.Mixed,default:[]},experience:{type:Schema.Types.Mixed,default:[]},location:{type:String,default:''}},{versionKey:false});
const Profile=mongoose.models.TvProfile||mongoose.model('TvProfile',schema,'profiles');
export const ProfileModel={
 async findByUserId(userId:string):Promise<IProfile|undefined>{const d=await Profile.findOne({user_id:userId}).lean();return d?plain<IProfile>(d):undefined;},
 async create(data:{user_id:string;full_name?:string}):Promise<IProfile>{const d=await Profile.create({id:newId(),...data});return plain<IProfile>(d);},
 async update(userId:string,data:Partial<IProfile>):Promise<IProfile|undefined>{const update:any={};for(const k of ['full_name','phone','avatar','cv_url','bio','skills','experience','location'])if((data as any)[k]!==undefined){let v=(data as any)[k];if((k==='skills'||k==='experience')&&typeof v==='string'){try{v=JSON.parse(v)}catch{}}update[k]=v;}if(Object.keys(update).length)await Profile.updateOne({user_id:userId},{$set:update},{upsert:true});return this.findByUserId(userId);},
 async updateAvatar(userId:string,url:string):Promise<void>{await Profile.updateOne({user_id:userId},{$set:{avatar:url}},{upsert:true});},
 async updateCV(userId:string,url:string):Promise<void>{await Profile.updateOne({user_id:userId},{$set:{cv_url:url}},{upsert:true});}
};
