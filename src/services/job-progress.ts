import type { Job, Status } from '../models';
import { todayInBelgrade } from './measurement-schedule';

export const progressDateFields = ['completionDeadline','measuredOn','completedOn','installedOn'] as const;
export function isJobDate(value: unknown): value is string {
 return typeof value==='string' && /^\d{4}-\d{2}-\d{2}$/.test(value)
  && Number(value.slice(0,4))>0 && Number.isFinite(Date.parse(value)) && new Date(value).toISOString().slice(0,10)===value;
}

// Scheduled measurement dates remain separate from the actual milestone dates.
export function jobProgressPatch(job:Job,patch:Partial<Job>,today=todayInBelgrade()):Partial<Job>{
 const next={...patch};
 if(!patch.status||patch.status===job.status)return next;
 if(job.status==='Merenje'&&!['Merenje','Odbijeno'].includes(patch.status))next.measuredOn=job.measuredOn||today;
 if(patch.status==='Završeno'||patch.status==='Ugrađeno')next.completedOn=job.completedOn||today;
 if(patch.status==='Ugrađeno')next.installedOn=job.installedOn||today;
 return next;
}

export function canFinishMeasurement(job:Job){
 return job.positions.length>0&&job.positions.every(position=>!position.measurementPending);
}

export function hasCompletionDeadline(job:Pick<Job,'completionDeadline'|'measuredOn'>){
 return isJobDate(job.completionDeadline)&&(!job.measuredOn||job.completionDeadline>=job.measuredOn);
}

export function canChangeJobStatus(job:Job,status:Status,completionDeadline=job.completionDeadline){
 return job.status!=='Ponuda'||status===job.status||hasCompletionDeadline({...job,completionDeadline});
}

/** Team line for a job nobody was assigned to measure; once measuring is over the assignment no longer matters. */
export function unassignedMeasurementText(job:Pick<Job,'status'|'measuredOn'>){
 if(job.status==='Merenje')return 'Merenje nije dodeljeno';
 return job.measuredOn?'Merenje završeno':'';
}

/** Serbian count word: 1 element, 2 elementa, 5 elemenata (also 21, 22, 25, while 11–14 take the last form). */
export function countWord(count:number,one:string,few:string,many:string){
 const units=Math.abs(count)%10,tens=Math.abs(count)%100;
 if(units===1&&tens!==11)return one;
 if(units>=2&&units<=4&&(tens<12||tens>14))return few;
 return many;
}
