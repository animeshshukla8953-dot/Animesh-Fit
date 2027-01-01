import 'fake-indexeddb/auto';
import {describe,it,expect} from 'vitest';
import {freshData,readData,saveData,mutateData} from '../src/database/db';
import {dataSchema,workoutSchema} from '../src/database/schema';
import {daily,report,exerciseHistory,volume,streak} from '../src/utils/stats';
import {csv,makeCSV,parseBackup} from '../src/utils/export';
import {day,shift,id,monthDays} from '../src/utils/dates';
const workout={id:'w1',date:'2026-12-31',name:'Training',kind:'Pull' as const,notes:'',exercises:[{id:'e1',name:'Row',sets:[{id:'s1',reps:10,weight:8,rest:60},{id:'s2',reps:8,weight:10,rest:90}]}]};
describe('local data model',()=>{
 it('starts with realistic empty records and validated preferences',()=>{const data=freshData();expect(dataSchema.parse(data)).toEqual(data);expect(data.workouts).toHaveLength(0);expect(data.photos).toHaveLength(0)});
 it('rejects invalid dates, sets, duplicates and malformed photos',()=>{expect(workoutSchema.safeParse({...workout,date:'2026-02-30'}).success).toBe(false);expect(workoutSchema.safeParse({...workout,exercises:[{id:'a',name:'Row',sets:[{id:'x',reps:-1,weight:0,rest:0}]}]}).success).toBe(false);expect(dataSchema.safeParse({...freshData(),workouts:[workout,workout]}).success).toBe(false);expect(dataSchema.safeParse({...freshData(),photos:[{id:'x',date:'2026-01-01',title:'Photo',notes:'',src:'https://example.com/photo'}]}).success).toBe(false)});
 it('persists and updates records without losing concurrent writes',async()=>{await saveData(freshData());await Promise.all([mutateData(d=>({...d,workouts:[workout]})),mutateData(d=>({...d,settings:{...d.settings,diet:'Vegetarian'}}))]);expect((await readData()).workouts).toEqual([workout]);await mutateData(d=>({...d,workouts:[]}));expect((await readData()).workouts).toEqual([])});
 it('rejects invalid restore before any database write',async()=>{const backup=new File(['{"version":1}'],'bad.json');await expect(parseBackup(backup)).rejects.toThrow();expect((await readData()).workouts).toEqual([])});
 it('round trips the JSON backup',async()=>{const data={...freshData(),workouts:[workout]};expect(await parseBackup(new File([JSON.stringify(data)],'backup.json'))).toEqual(data)});
});
describe('reports and exports',()=>{
 it('calculates weekly totals, strength and load volume',()=>{const d={...freshData(),workouts:[workout]};expect(volume(workout)).toBe(160);expect(report(d,workout.date,7).at(-1)?.sets).toBe(2);expect(exerciseHistory(d,'row')[0].weight).toBe(10);expect(makeCSV(d,'workouts')).toContain('"Row","2","8","10","90"')});
 it('handles dates and habit history',()=>{const d=freshData(),today=day(),h=d.habits[0];d.habitLogs=[{habitId:h.id,date:today,done:true},{habitId:h.id,date:shift(today,-1),done:true}];expect(streak(d,h.id,today)).toBe(2);expect(daily(d,today).done).toBe(1);expect(monthDays('2024-02')).toHaveLength(29);expect(shift('2026-12-31',1)).toBe('2027-01-01');expect(id()).not.toBe(id())});
 it('escapes formula-like and quoted CSV cells',()=>{expect(csv([['=1+1','a"b',2]])).toBe('"\'=1+1","a""b","2"')});
});
