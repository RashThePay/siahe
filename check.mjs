import {align,empty,back} from './src/trace.js'
import assert from 'node:assert/strict'
const text='از قضا آن روز باد نمی‌آمد.'
const d=empty('a',text,'م'.repeat(text.length))
const x=align(text+' ادامه',[d],'ه')
assert.equal(x.marks,d.marks+'ه'.repeat(6))
assert.equal(back({...d,events:[{changes:[{at:0,len:2,was:empty('','الف')}]}]},0).text,'الف'+text.slice(2))
console.log('ok')
import {trail} from './src/trace.js'
const old=empty('old','ميرزا آن روز روی عرشه ایستاده بود.')
old.marks='م'.repeat(old.text.length)
const revised=empty('new','باد خوابید.')
revised.events=[{kind:'ویرایش',changes:[{at:0,was:old,len:0,add:''}]}]
assert.equal(align(old.text.replace('ي','ی'),[revised],'ه').marks,old.marks)
const item=empty('d','قبل شب پایان')
item.events=[{kind:'ویرایش',changes:[{at:4,len:2,was:empty('','روز'),add:'شب'}]}]
assert.equal([...trail(item,4,6)][0].part.text,'روز')
