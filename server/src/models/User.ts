import mongoose, { Schema } from 'mongoose';
import { newId, plain } from './_helpers';
export interface IUser { id: string; email: string; password_hash: string; role: 'candidate'|'employer'|'admin'; status: 'active'|'blocked'; created_at: string; }
export interface IUserPublic { id: string; email: string; role: string; status: string; created_at: string; }
const schema = new Schema({ id:{type:String,default:newId,unique:true,index:true}, email:{type:String,required:true,unique:true,lowercase:true,index:true}, password_hash:{type:String,required:true}, role:{type:String,enum:['candidate','employer','admin'],required:true}, status:{type:String,enum:['active','blocked'],default:'active'}, created_at:{type:String,default:()=>new Date().toISOString()} }, {versionKey:false});
const User = mongoose.models.TvUser || mongoose.model('TvUser',schema,'users');
export const UserModel = {
 async findByEmail(email:string):Promise<IUser|undefined>{const d=await User.findOne({email:email.toLowerCase()}).lean();return d?plain<IUser>(d):undefined;},
 async findById(id:string):Promise<IUser|undefined>{const d=await User.findOne({id}).lean();return d?plain<IUser>(d):undefined;},
 async findByIdPublic(id:string):Promise<IUserPublic|undefined>{const d=await User.findOne({id}).select('-password_hash').lean();return d?plain<IUserPublic>(d):undefined;},
 async create(data:{email:string;password_hash:string;role:string}):Promise<IUser>{const d=await User.create({id:newId(),...data});return plain<IUser>(d);},
 async findAll(p:{page:number;limit:number;role?:string;status?:string;search?:string}):Promise<{users:any[];total:number}>{const f:any={};if(p.role)f.role=p.role;if(p.status)f.status=p.status;if(p.search){const re={$regex:p.search,$options:'i'};const matchingProfiles=await mongoose.model('TvProfile').find({full_name:re}).select('user_id').lean();f.$or=[{email:re},{id:{$in:matchingProfiles.map((x:any)=>x.user_id)}}];}const [docs,total]=await Promise.all([User.find(f).select('-password_hash').sort({created_at:-1}).skip((p.page-1)*p.limit).limit(p.limit).lean(),User.countDocuments(f)]);const users=[];for(const d of docs){const [profile,company]=await Promise.all([mongoose.model('TvProfile').findOne({user_id:d.id}).lean(),mongoose.model('TvCompany').findOne({user_id:d.id}).lean()]);users.push({...plain(d),full_name:(profile as any)?.full_name||'',phone:(profile as any)?.phone||'',avatar:(profile as any)?.avatar||'',company_name:(company as any)?.company_name||''});}return {users,total};},
 async updateStatus(id:string,status:'active'|'blocked'):Promise<boolean>{const r=await User.updateOne({id},{$set:{status}});return r.modifiedCount>0;},
 async countByRole(role:string):Promise<number>{return User.countDocuments({role});},
 async count():Promise<number>{return User.countDocuments();},
 async getMonthlyStats(months=6):Promise<any[]>{const since=new Date();since.setMonth(since.getMonth()-months);return User.aggregate([{$addFields:{createdDate:{$dateFromString:{dateString:'$created_at',onError:new Date(0)}}}},{$match:{createdDate:{$gte:since}}},{$group:{_id:{$dateToString:{format:'%Y-%m',date:'$createdDate'}},count:{$sum:1}}},{$sort:{_id:1}},{$project:{_id:0,month:'$_id',count:1}}]);}
};
