// Time chart on the race page (picture uploaded 15 Dec 2026), read 26 Dec 2026. Clock times on 9 Jan 2027, UTC+7.
// alt: the Runner Guide (p. 57) prints later times for two gates. Which one is newest is unknown, so the page counts against the earlier ones.
// up: metres climbed from the start, from the same chart.
var TRAIL_RACE=(function(){
  function t(h,m){return Date.UTC(2027,0,9,h-7,m)/1000;}
  return {name:'50K Elephant',total:54300,waves:{A:t(5,0),B:t(5,10)},gates:[
    {name:'Goat Trail',s:8700,up:378,cut:t(8,0),lat:11.916116,lon:108.411929},
    {name:'Maple Leaf (lượt đi)',s:16300,up:698,cut:0,lat:11.871416,lon:108.407358},
    {name:'Lam Ha Basecamp',s:22800,up:1019,cut:0,lat:11.838621,lon:108.404664},
    {name:'Gan Reo',s:29800,up:1313,cut:t(13,0),alt:t(14,0),lat:11.809154,lon:108.386542},
    {name:'Elephant Hill',s:31900,up:1550,cut:t(14,0),alt:t(15,0),lat:11.809434,lon:108.396958},
    {name:'Pinhatt Em',s:43300,up:2504,cut:t(19,30),lat:11.873959,lon:108.433013},
    {name:'Maple Leaf (lượt về)',s:50800,up:2933,cut:0,lat:11.871128,lon:108.407996},
    {name:'Clay Tunnel, về đích',s:54300,up:3049,cut:t(23,40),lat:11.883651,lon:108.413276}]};
})();
if(typeof module!=='undefined')module.exports=TRAIL_RACE;
