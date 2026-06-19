import React, { useState, useEffect, useRef } from 'react';
import * as Tone from 'tone';
import { Play, Pause, Mic, Settings, Home } from 'lucide-react'; // 🎯 Home 아이콘 추가 수령
import BackingTrackPlayer from './BackingTrackPlayer';

// =========================================================================
// 🎯 [교정 완결] 전역 유실 차단용 대시보드, 5도권, 모달 통합 스타일 시트
// =========================================================================
const DASHBOARD_STYLE = {
  inlineDashboard: { width: '100%', display: 'grid', gridTemplateColumns: '1.2fr 0.9fr 0.9fr', gap: '12px', marginTop: '20px', backgroundColor: '#111827', padding: '12px', borderRadius: '24px', border: '1px solid #374151', boxSizing: 'border-box' },
  controlBox: { display: 'flex', alignItems: 'center', gap: '10px', backgroundColor: '#1f2937', padding: '10px 14px', borderRadius: '18px', border: '1px solid #374151', minWidth: 0, boxSizing: 'border-box', width: '100%', height: '100px' },
  playBtn: { border: 'none', backgroundColor: '#22c55e', color: 'white', width: '32px', height: '32px', borderRadius: '50%', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  label: { fontSize: '11px', color: '#94a3b8', fontWeight: '700', display: 'block', marginBottom: '2px', fontFamily: '"Noto Sans KR", sans-serif' }
};

const CIRCLE_STYLE = { // 👈 🎯 누락되었던 변수명과 중괄호 쌍을 완벽하게 주입하여 빌드 에러 패치 완료!
  container: { 
    display: 'flex', 
    flexDirection: 'row', 
    alignItems: 'center', 
    justifyContent: 'center', 
    gap: '4vw', 
    width: '100vw', 
    height: '100vh',        
    boxSizing: 'border-box', 
    backgroundColor: '#050a14', 
    color: 'white', 
    fontFamily: '"Noto Sans KR", sans-serif', // 👈 5도권 서클 룸의 글꼴도 본고딕 서체로 싱크 통일
    padding: '20px', 
    overflow: 'hidden',     
    touchAction: 'none',    
    userSelect: 'none'
  },
  circleWrapper: { position: 'relative', width: '82vmin', height: '82vmin', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  rotatableWheel: (angle, isDragging) => ({ position: 'absolute', width: '100%', height: '100%', borderRadius: '50%', zIndex: 10, transform: `rotate(${angle}deg)`, cursor: isDragging ? 'grabbing' : 'grab', overflow: 'visible', transition: isDragging ? 'none' : 'transform 0.4s cubic-bezier(0.25, 1, 0.5, 1)' }),
  wheelBg: { width: '100%', height: '100%', borderRadius: '50%', position: 'absolute', background: 'conic-gradient(#e51c23 0deg 30deg, #f57c00 30deg 60deg, #ffb74d 60deg 90deg, #fdd835 90deg 120deg, #aeea00 120deg 150deg, #4caf50 150deg 180deg, #00b0ff 180deg 210deg, #00e5ff 210deg 240deg, #2979ff 240deg 270deg, #3f51b5 270deg 300deg, #673ab7 300deg 330deg, #e91e63 330deg 360deg)', transform: 'rotate(-15deg)', zIndex: 1 },
  innerMask: { position: 'absolute', width: '60%', height: '60%', backgroundColor: '#050a14', borderRadius: '50%', top: '20%', left: '20%', zIndex: 2, boxShadow: 'inset 0 2px 6px rgba(0,0,0,0.45)' }, 
  centerCore: { position: 'absolute', width: '25%', height: '25%', backgroundColor: '#111827', borderRadius: '50%', zIndex: 30, border: '2px solid #374151', boxShadow: '0 4px 10px rgba(0,0,0,0.5)', overflow: 'visible' },
  coreCenterContent: { position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', zIndex: 35, textAlign: 'center', width: '90%' },
  staticCurvedSvgOverlay: { position: 'absolute', top: '-1%', left: '-1%', width: '102%', height: '102%', zIndex: 32 },
  textLayerWrapper: { position: 'absolute', width: '100%', height: '100%', top: 0, left: 0, zIndex: 5 },
  nodeSectorBtn: { position: 'absolute', background: 'none', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 0, margin: 0, zIndex: 12, fontFamily: 'inherit' },
  btnStyleMaj: { width: '9.5vw', maxWidth: '70px', height: '6.5vw', maxHeight: '50px', fontSize: 'calc(12px + 1.2vmin)', fontWeight: '600', color: '#ffffff', textShadow: '-2px -2px 0 #000, 2px -2px 0 #000, -2px 2px 0 #000, -2px 2px 0 #000, 0px 3px 5px rgba(0,0,0,0.9)' },
  btnStyleMin: { width: '8vw', maxWidth: '60px', height: '5vw', maxHeight: '40px', fontSize: 'calc(9px + 0.8vmin)', fontWeight: '600', color: '#a3b8cc', textShadow: '0px 1px 3px rgba(0,0,0,0.8)' },
  signatureTextBadge: (opacity, isSharp, isFlat) => ({ position: 'absolute', zIndex: 11, fontSize: opacity === 1 ? 'calc(14px + 1.5vmin)' : 'calc(11px + 1.2vmin)', fontWeight: '600', display: 'flex', alignItems: 'center', justifyContent: 'center', pointerEvents: 'none', opacity: opacity, color: isSharp ? '#ef4444' : (isFlat ? '#3b82f6' : '#64748b'), transition: 'opacity 0.15s ease, transform 0.4s', fontFamily: 'inherit' }),
  romanDegreeBadge: { position: 'absolute', zIndex: 8, fontSize: 'calc(12px + 1vmin)', fontWeight: '600', color: '#a3b8cc', display: 'flex', alignItems: 'center', justifyContent: 'center', pointerEvents: 'none', fontFamily: 'inherit' },
  staticOverlayLayer: { position: 'absolute', width: '100%', height: '100%', top: 0, left: 0, zIndex: 20, pointerEvents: 'none' },
  staticFixedPositionBadge: { position: 'absolute', zIndex: 25, width: '40vmin', height: '4vmin', fontSize: 'calc(10px + 0.8vmin)', fontWeight: '600', color: '#ffffff', display: 'flex', alignItems: 'center', justifyContent: 'center', textShadow: '0px 2px 4px rgba(0, 0, 0, 0.65)', fontFamily: 'inherit' },
  tablePanel: { width: '28vw', maxWidth: '520px', minWidth: '320px', flexShrink: 0 },
  clickablePanelTitle: { fontSize: 'calc(14px + 0.6vmin)', fontWeight: 'bold', marginBottom: '15px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '3px solid #374151', padding: '0 16px', borderRadius: '12px', backgroundColor: '#111827', height: '55px', border: '1px solid #374151', boxSizing: 'border-box', cursor: 'pointer', fontFamily: 'inherit' },
  dynamicTitleValue: (isBlue) => ({ fontSize: 'calc(14px + 0.8vmin)', fontWeight: '600', letterSpacing: '-0.3px', color: isBlue ? '#3b82f6' : '#10b981' }),
  table: { width: '100%', borderCollapse: 'collapse', boxShadow: '0 4px 15px rgba(0,0,0,0.5)' },
  thTd: { border: '1px solid #374151', padding: '1.2vh 1vw', textAlign: 'center', fontSize: 'calc(11px + 0.6vmin)', color: '#cbd5e1', fontFamily: 'inherit' },
  headerTheme: (isGreen) => ({ backgroundColor: isGreen ? '#10b981' : '#2563eb', color: 'white', fontWeight: 'bold', fontSize: 'calc(13px + 0.8vmin)' }),
  bgGray: { backgroundColor: '#1f2937', fontWeight: 'bold', fontSize: 'calc(11px + 0.6vmin)', color: '#94a3b8' }
};

const MODAL_STYLE = {
  modalOverlay: { position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.85)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 2000 },
  modalContent: { 
    backgroundColor: '#111827', 
    width: '600px',           
    maxWidth: '90vw',         
    maxHeight: '80vh',        
    overflowY: 'auto',        
    borderRadius: '28px', 
    padding: '35px',          
    border: '1px solid #374151', 
    color: 'white',
    boxShadow: '0 20px 50px rgba(0,0,0,0.6)',
    fontFamily: '"Noto Sans KR", sans-serif' // 👈 설정창 폰트 가독성도 함께 통일화 완결
  },
  saveBtn: { width: '100%', padding: '16px', borderRadius: '12px', border: 'none', backgroundColor: '#10b981', color: 'black', fontWeight: '700', fontSize: '18px', cursor: 'pointer', marginTop: '12px', fontFamily: 'inherit' }
};

// =========================================================================
// 🎯 [교정 완결] 크로마틱 하모니카 12홀 이미지 기반 음정 오프셋 매핑 (C4 = 0 기준)
// =========================================================================
const CHROMATIC_LAYOUT = {
  holes: JSON.parse(" [1,2,3,4,5,6,7,8,9,10,11,12] ".trim()),
  // 행 2: Standard Blow [C4, E4, G4, C5, C5, E5, G5, C6, C6, E6, G6, C7]
  blow: JSON.parse(" [0,4,7,12,12,16,19,24,24,28,31,36] ".trim()), 
  // 행 4: Standard Draw [D4, F4, A4, B4, D5, F5, A5, B5, D6, F6, A6, B6]
  draw: JSON.parse(" [2,5,9,11,14,17,21,23,26,29,33,35] ".trim()), 
  // 행 1: Slider In Blow [Db4, F4, Ab4, Db5, Db5, F5, Ab5, Db6, Db6, F6, Ab6, Db7]
  sliderBlow: JSON.parse(" [1,5,8,13,13,17,20,25,25,29,32,37] ".trim()), 
  // 행 5: Slider In Draw [Eb4, Gb4, Bb4, C5, Eb5, Gb5, Bb5, C6, Eb6, Gb6, Bb6, D7]
  sliderDraw: JSON.parse(" [3,6,10,12,15,18,22,24,27,30,34,38] ".trim())
};

// 크로마틱 전용 8대 마스터 튜닝 레이아웃 매핑
const CHROMATIC_TUNINGS = {
  'Standard': { ...CHROMATIC_LAYOUT },
  'Bebop': {
    holes: JSON.parse("[1,2,3,4,5,6,7,8,9,10,11,12]"),
    // 행 2: Standard Blow [C4, E4, G4, Bb4, C5, E5, G5, Bb5, C6, E6, G6, C7] (4,8,12홀 Bb 변환)
    blow: JSON.parse("[0,4,7,10,12,16,19,22,24,28,31,36]"),
    // 행 4: Standard Draw [D4, F4, A4, B4, D5, F5, A5, B5, D6, F6, A6, B6] (기존 순정 유지)
    draw: JSON.parse("[2,5,9,11,14,17,21,23,26,29,33,35]"),
    // 행 1: Slider In Blow [Db4, F4, Ab4, B4, Db5, F5, Ab5, B5, Db6, F6, Ab6, Db7] (4,8,12홀 B 변환)
    sliderBlow: JSON.parse("[1,5,8,11,13,17,20,23,25,29,32,37]"),
    // 행 5: Slider In Draw [Eb4, Gb4, Bb4, C5, Eb5, Gb5, Bb5, C6, Eb6, Gb6, Bb6, D7] (기존 순정 유지)
    sliderDraw: JSON.parse("[3,6,10,12,15,18,22,24,27,30,34,38]")
  }, 
  'C6': {
    holes: JSON.parse("[1,2,3,4,5,6,7,8,9,10,11,12]"),
    // 행 2: Standard Blow [C4, E4, G4, A4, C5, E5, G5, A5, C6, E6, G6, C7] 
    blow: JSON.parse("[0,4,7,9,12,16,19,21,24,28,31,36]"),
    // 행 4: Standard Draw [D4, F4, A4, B4, D5, F5, A5, B5, D6, F6, A6, B6] 
    draw: JSON.parse("[2,5,9,11,14,17,21,23,26,29,33,35]"),
    // 행 1: Slider In Blow [Db4, F4, Ab4, Bb4, Db5, F5, Ab5, Bb5, Db6, F6, Ab6, Db7] 
    sliderBlow: JSON.parse("[1,5,8,10,13,17,20,22,25,29,32,37]"),
    // 행 5: Slider In Draw [Eb4, Gb4, Bb4, C5, Eb5, Gb5, Bb5, C6, Eb6, Gb6, Bb6, D7] 
    sliderDraw: JSON.parse("[3,6,10,12,15,18,22,24,27,30,34,38]")
    },
  'C6 Bebop': {
    holes: JSON.parse("[1,2,3,4,5,6,7,8,9,10,11,12]"),
    // 행 2: Standard Blow [C4, E4, G4, A4, C5, E5, G5, A5, C6, E6, G6, A6] 
    blow: JSON.parse("[0,4,7,9,12,16,19,21,24,28,31,33]"),
    // 행 4: Standard Draw [D4, F4, A4, B4, D5, F5, A5, B5, D6, F6, A6, B6] 
    draw: JSON.parse("[2,5,9,11,14,17,21,23,26,29,33,35]"),
    // 행 1: Slider In Blow [Db4, F4, Ab4, Bb4, Db5, F5, Ab5, Bb5, Db6, F6, Ab6, Bb6] 
    sliderBlow: JSON.parse("[1,5,8,10,13,17,20,22,25,29,32,34]"),
    // 행 5: Slider In Draw [Eb4, Gb4, Bb4, C5, Eb5, Gb5, Bb5, C6, Eb6, Gb6, Bb6, C7] 
    sliderDraw: JSON.parse("[3,6,10,12,15,18,22,24,27,30,34,36]")
    },
  'Diminished': {
    holes: JSON.parse(" [1,2,3,4,5,6,7,8,9,10,11,12] ".trim()),
    // 행 2: Standard Blow [C4, Eb4, Gb4, A4, C5, Eb5, Gb5, A5, C6, Eb6, Gb6, A6]
    blow: JSON.parse(" [0,3,6,9,12,15,18,21,24,27,30,33] ".trim()), 
    // 행 4: Standard Draw [D4, F4, Ab4, B4, D5, F5, A5, B5, D6, F6, Ab6, B6]
    draw: JSON.parse(" [2,5,8,11,14,17,20,23,26,29,32,35] ".trim()), 
    // 🎯 [교정] 주표 오타 패치: 주석에 Bb5, Bb6로 잘못 표기된 곳을 실제 옥타브와 숫자(10,22,34)에 맞게 Bb4, Bb5로 수정했습니다.
    // 행 1: Slider In Blow [Db4, E4, G4, Bb4, Db5, E5, G5, Bb5, Db6, E6, G6, Bb6]
    sliderBlow: JSON.parse(" [1,4,7,10,13,16,19,22,25,28,31,34] ".trim()), 
    // 행 5: Slider In Draw [Eb4, Gb4, A4, C5, Eb5, Gb5, A5, C6, Eb6, Gb6, A6, C7]
    sliderDraw: JSON.parse(" [3,6,9,12,15,18,21,24,27,30,33,36] ".trim())
  }, // 👈 기존의 닫는 중괄호 문법 노이즈 보정
  
  'Augmented': {
    // 🎯 [검증 결과]: 100% 완전무결합니다! 오차 없이 완벽하게 수치를 적으셨습니다.
    holes: JSON.parse(" [1,2,3,4,5,6,7,8,9,10,11,12] ".trim()),
    // 행 2: Standard Blow [C4, E4, Ab4, C5, E5, Ab5, C6, E6, Ab6, C7, E7, Ab7]
    blow: JSON.parse(" [0,4,8,12,16,20,24,28,32,36,40,44] ".trim()), 
    // 행 4: Standard Draw [D4, Gb4, Bb4, D5, Gb5, Bb5, D6, Gb6, Bb6, D7, Gb7, Bb7]
    draw: JSON.parse(" [2,6,10,14,18,22,26,30,34,38,42,46] ".trim()), 
    // 행 1: Slider In Blow [Db4, F4, A4, Db5, F5, A5, Db6, F6, A6, Db7, F7, A7]
    sliderBlow: JSON.parse(" [1,5,9,13,17,21,25,29,33,37,41,45] ".trim()), 
    // 행 5: Slider In Draw [Eb4, G4, B4, Eb5, G5, B5, Eb6, G6, B6, Eb7, G7, B7]
    sliderDraw: JSON.parse(" [3,7,11,15,19,23,27,31,35,39,43,47] ".trim())
  }, // 👈 세미콜론 노이즈를 쉼표로 리팩토링
  
  'Whole Tone': {
    holes: JSON.parse(" [1,2,3,4,5,6,7,8,9,10,11,12] ".trim()),
    // 🎯 [교정] 홀 7~12 후반부 옥타브 전면 대수정!
    // 기존에 작성하신 숫자대로 진행하면 7번 홀에서 갑자기 음이 뚝 떨어져서 자판이 망가집니다.
    // 홀 7~12의 주석 음정 명칭인 [C5, D5, E5...]에 맞추어 오프셋 정수를 정배열로 정밀 복원했습니다.
    // 행 2: Standard Blow [C4, D4, E4, Gb4, Ab4, Bb4, C5, D5, E5, Gb5, Ab5, Bb5]
    blow: JSON.parse(" [0,2,4,6,8,10,12,14,16,18,20,22] ".trim()), 
    // 행 4: Standard Draw [D4, E4, Gb4, Ab4, Bb4, C5, D5, E5, Gb5, Ab5, Bb5, C6]
    draw: JSON.parse(" [2,4,6,8,10,12,14,16,18,20,22,24] ".trim()), 
    // 행 1: Slider In Blow [Db4, Eb4, F4, G4, A4, B4, Db5, Eb5, F5, G5, A5, B5]
    sliderBlow: JSON.parse(" [1,3,5,7,9,11,13,15,17,19,21,23] ".trim()), 
    // 행 5: Slider In Draw [Eb4, F4, G4, A4, B4, Db5, Eb5, F5, G5, A5, B5, Db6]
    sliderDraw: JSON.parse(" [3,5,7,9,11,13,15,17,19,21,23,25] ".trim())
    }, // 👈 세미콜론 탈락 가드 보정
    'Orchestra': {
    holes: JSON.parse(" [1,2,3,4,5,6,7,8,9,10,11,12] ".trim()),
    
    // 🎯 행 2: Standard Blow [G3, C4, C4, E4, G4, C5, C5, E5, G5, C6, C6, E6]
    // G3(-5), C4(0), C4(0), E4(4), G4(7), C5(12), C5(12), E5(16), G5(19), C6(24), C6(24), E6(28)
    blow: JSON.parse(" [-5,0,0,4,7,12,12,16,19,24,24,28] ".trim()), 
    
    // 🎯 행 4: Standard Draw [A3, B3, D4, F4, A4, B4, D5, F5, A5, B5, D6, F6]
    // A3(-3), B3(-1), D4(2), F4(5), A4(9), B4(11), D5(14), F5(17), A5(21), B5(23), D6(26), F6(29)
    draw: JSON.parse(" [-3,-1,2,5,9,11,14,17,21,23,26,29] ".trim()), 
    
    // 🎯 행 1: Slider In Blow [Ab3, Db4, Db4, F4, Ab4, Db5, Db5, F5, Ab5, Db6, Db6, F6]
    // Ab3(-4), Db4(1), Db4(1), F4(5), Ab4(8), Db5(13), Db5(13), F5(17), Ab5(20), Db6(25), Db6(25), F6(29)
    sliderBlow: JSON.parse(" [-4,1,1,5,8,13,13,17,20,25,25,29] ".trim()), 
    
    // 🎯 행 5: Slider In Draw [Bb3, C4, Eb4, Gb4, Bb4, C5, Eb5, Gb5, Bb5, C6, Eb6, Gb6]
    // Bb3(-2), C4(0), Eb4(3), Gb4(6), Bb4(10), C5(12), Eb5(15), Gb5(18), Bb5(22), C6(24), Eb6(27), Gb6(30)
    sliderDraw: JSON.parse(" [-2,0,3,6,10,12,15,18,22,24,27,30] ".trim())
  }

};


// (기존 다이아토닉 5도권 keysCircleData 및 romanDegrees, fixedPositionLabels 구조는 통합 유지)
const keysCircleData = [
  { idx: 0, major: "C",  minor: "Am",  roman: "I",   pos: "1st", angle: 0,   sharpFlat: "⚠️ Natural", type: "natural", displaySig: "♮" },
  { idx: 1, major: "G",  minor: "Em",  roman: "V",   pos: "2nd", angle: 30,  sharpFlat: "1 ♯", type: "sharp", displaySig: "1♯" },
  { idx: 2, major: "D",  minor: "Bm",  roman: "II",  pos: "3rd", angle: 60,  sharpFlat: "2 ♯", type: "sharp", displaySig: "2♯" },
  { idx: 3, major: "A",  minor: "F♯m", roman: "VI",  pos: "4th", angle: 90,  sharpFlat: "3 ♯", type: "sharp", displaySig: "3♯" },
  { idx: 4, major: "E",  minor: "C♯m", roman: "III", pos: "5th", angle: 120, sharpFlat: "4 ♯", type: "sharp", displaySig: "4♯" },
  { idx: 5, major: "B",  minor: "G♯m", roman: "VII", pos: "6th", angle: 150, sharpFlat: "5 ♯", type: "sharp", displaySig: "5♯" },
  { idx: 6, major: "G♭", minor: "E♭m", roman: "IV",  pos: "7th", angle: 180, sharpFlat: "6 ♭ / 6 ♯", type: "flat", displaySig: "6♭" },
  { idx: 7, major: "D♭", minor: "Bbm",  roman: "I♭",  angle: 210, sharpFlat: "5 ♭", type: "flat", displaySig: "5♭" }, 
  { idx: 8, major: "A♭", minor: "Fm",  roman: "V♭",  pos: "9th", angle: 240, sharpFlat: "4 ♭", type: "flat", displaySig: "4♭" },
  { idx: 9, major: "E♭", minor: "Cm",  roman: "II♭", pos: "10th", angle: 270, sharpFlat: "3 ♭", type: "flat", displaySig: "3♭" },
  { idx: 10, major: "B♭", minor: "Gm",  roman: "VI♭", pos: "11th", angle: 300, sharpFlat: "2 ♭", type: "flat", displaySig: "2♭" },
  { idx: 11, major: "F",  minor: "Dm",  roman: "III♭", pos: "12th", angle: 330, sharpFlat: "1 ♭", type: "flat", displaySig: "1♭" }
];
const romanDegrees = [
  { text: "I", angle: 0 }, { text: "V", angle: 30 }, { text: "IIm", angle: 60 },
  { text: "VIm", angle: 90 }, { text: "IIIm", angle: 120 }, { text: "VIIdim", angle: 150 },
  { text: "IV", angle: 330 }
];
const fixedPositionLabels = [
  { text: "1st", harmonicaAngle: 0, songAngle: 0 },
  { text: "2nd", harmonicaAngle: 30, songAngle: -30 },
  { text: "12th", harmonicaAngle: -30, songAngle: 30 },
  { text: "3rd", harmonicaAngle: 60, songAngle: -60 },
  { text: "4th", harmonicaAngle: 90, songAngle: -90 },
  { text: "5th", harmonicaAngle: 120, songAngle: -120 }
];

// =========================================================================
// 🎯 [교정] 3대 대메뉴 통합 분기형 마스터 라우터 허브 (싱글파일 앱 제어)
// =========================================================================
export default function SingleFileAppRouter() {
  const [currentPath, setCurrentPath] = useState('/');

  useEffect(() => {
    const handleHashChange = () => {
      const hash = window.location.hash || '#/';
      setCurrentPath(hash.replace('#', ''));
    };
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  // 💡 가상 라우터 상태 스위칭 트리 분기 구조
  if (currentPath === '/diatonic') {
    return <App activeMode="diatonic" onGoHome={() => { window.location.hash = '#/'; setCurrentPath('/'); }} />;
  }
  if (currentPath === '/chromatic') {
    return <App activeMode="chromatic" onGoHome={() => { window.location.hash = '#/'; setCurrentPath('/'); }} />;
  }
  if (currentPath === '/circle-of-fifths') {
    return <NewFeaturePage onRouteClick={() => { window.location.hash = '#/'; setCurrentPath('/'); }} />;
  }
  if (currentPath === '/guide') { // 🎯 사용 설명서 독립 분기 채널 개설
    return <AppGuidePage onRouteClick={() => { window.location.hash = '#/'; setCurrentPath('/'); }} />;
  }

  // 기본 홈 메인 메뉴 화면 진입
  return (
    <MainMenuHub 
      onSelectMode={(path) => { window.location.hash = `#${path}`; setCurrentPath(path); }} 
    />
  );
}

// =========================================================================
// 🎯 [신규] 3대 하모니카 트레이닝 코어 진입용 스마트 포탈 홈 메뉴
// =========================================================================
function MainMenuHub({ onSelectMode }) {
  const hubStyle = {
    container: { width: '100vw', minHeight: '100vh', backgroundColor: '#050a14', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', boxSizing: 'border-box', fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, sans-serif', padding: '40px 20px' },
    title: { fontSize: 'calc(24px + 1.5vw)', fontWeight: '600', color: '#10b981', marginBottom: '10px', letterSpacing: '-1px', textAlign: 'center', textShadow: '0 4px 12px rgba(0,0,0,0.5)' },
    subtitle: { fontSize: 'calc(14px + 0.3vw)', fontWeight: '600', color: '#64748b', marginBottom: '50px', textAlign: 'center' },
    grid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '25px', width: '100%', maxWidth: '1100px', boxSizing: 'border-box' },
    card: { background: '#111827', border: '1px solid #1e293b', borderRadius: '24px', padding: '35px 25px', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', transition: 'all 0.2s ease', boxShadow: '0 10px 30px rgba(0,0,0,0.3)', userSelect: 'none' },
    cardTitle: { fontSize: '20px', fontWeight: '700', color: '#ffffff', marginBottom: '12px', fontFamily: '"Noto Sans KR", sans-serif' },
    cardDesc: { fontSize: '13px', color: '#94a3b8', textAlign: 'center', lineHeight: '1.6', fontFamily: '"Noto Sans KR", sans-serif' }
  };

  return (
    <div style={{ ...hubStyle.container, minHeight: '100vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', backgroundColor: '#050a14' }}>
      <h1 style={{ fontSize: 'calc(24px + 1.5vw)', fontWeight: '700', color: '#10b981', marginBottom: '3px', fontFamily: '"Noto Sans KR", sans-serif' }}>Harmonica Training Center</h1>
      <p style={{ fontSize: '15px', color: '#10b981', marginBottom: '10px', fontFamily: '"Noto Sans KR", sans-serif' }}> Ver. 2.0 </p>
      <p style={{ fontSize: '15px', color: '#64748b', marginBottom: '40px', fontFamily: '"Noto Sans KR", sans-serif' }}>원하시는 하모니카 트레이닝 코스를 선택하세요</p>
            
      <div style={hubStyle.grid}>
        <div 
          style={hubStyle.card} 
          onClick={() => onSelectMode('/diatonic')}
          onMouseEnter={(e) => { e.currentTarget.style.borderColor = '#2563eb'; e.currentTarget.style.transform = 'translateY(-5px)'; }}
          onMouseLeave={(e) => { e.currentTarget.style.borderColor = '#1e293b'; e.currentTarget.style.transform = 'translateY(0)'; }}
        >
          <span style={hubStyle.cardTitle}>Diatonic Harmonica</span>
          <p style={hubStyle.cardDesc}>다이아토닉 하모니카 트레이닝 센터<br />하프 튜닝 및 스케일 모드 연습</p>
        </div>

        <div 
          style={hubStyle.card} 
          onClick={() => onSelectMode('/chromatic')}
          onMouseEnter={(e) => { e.currentTarget.style.borderColor = '#10b981'; e.currentTarget.style.transform = 'translateY(-5px)'; }}
          onMouseLeave={(e) => { e.currentTarget.style.borderColor = '#1e293b'; e.currentTarget.style.transform = 'translateY(0)'; }}
        >
          <span style={hubStyle.cardTitle}>Chromatic Harmonica</span>
          <p style={hubStyle.cardDesc}>크로마틱 하모니카 트레이닝 센터<br />하프 튜닝 및 스케일 모드 연습</p>
        </div>

        <div 
          style={hubStyle.card} 
          onClick={() => onSelectMode('/circle-of-fifths')}
          onMouseEnter={(e) => { e.currentTarget.style.borderColor = '#4f46e5'; e.currentTarget.style.transform = 'translateY(-5px)'; }}
          onMouseLeave={(e) => { e.currentTarget.style.borderColor = '#1e293b'; e.currentTarget.style.transform = 'translateY(0)'; }}
        >
          <span style={hubStyle.cardTitle}>The Circle of Fifths</span>
          <p style={hubStyle.cardDesc}>5도권 서클<br />하프키 포지션 응용 조견</p>
        </div>
        <div 
          style={hubStyle.card} 
          onClick={() => onSelectMode('/guide')} 
          onMouseEnter={(e) => { e.currentTarget.style.borderColor = '#f59e0b'; e.currentTarget.style.transform = 'translateY(-5px)'; }} 
          onMouseLeave={(e) => { e.currentTarget.style.borderColor = '#1e293b'; e.currentTarget.style.transform = 'translateY(0)'; }}
        >
          <span style={{ ...hubStyle.cardTitle, color: '#f59e0b' }}>Help & Contact</span>
          <p style={hubStyle.cardDesc}>기본 사용법 가이드<br />Contact Info</p>
        </div>
      </div>
    </div>
  );
}

// 🎯 기존 다이아토닉용 가로 수평 레이아웃 메타데이터 복원
const HARP_LAYOUT = {
  holes: "1,2,3,4,5,6,7,8,9,10".split(',').map(num => parseInt(num, 10)),
  blow: "0,4,7,12,16,19,24,28,31,36".split(',').map(num => parseInt(num, 10)), 
  draw: "2,7,11,14,17,21,23,26,29,33".split(',').map(num => parseInt(num, 10)), 
  topSpecials: [
    [3, null], [8, null], [12, null], [15, null], [18, null], [22, null], [null, null], [27, null], [30, null], [35, 46]
  ],
  bottomSpecials: [
    [1, null, null], [6, 5, null], [10, 9, 8], [13, null, null], [null, null, null], [20, null, null], [25, null, null], [29, null, null], [32, null, null], [37, null, null]
  ]
};

const standardKeys = {
  'C': { semi: 0, oct: 4 }, 'Db': { semi: 1, oct: 4 }, 'D': { semi: 2, oct: 4 },
  'Eb': { semi: 3, oct: 4 }, 'E': { semi: 4, oct: 4 }, 'F': { semi: 5, oct: 4 },
  'F#': { semi: 6, oct: 4 }, 'G': { semi: 7, oct: 3 }, 'Ab': { semi: 8, oct: 3 },
  'A': { semi: 9, oct: 3 }, 'Bb': { semi: 10, oct: 3 }, 'B': { semi: 11, oct: 3 },
  'High G': { semi: 7, oct: 4 }
};
const lowKeys = {
  'LC': { semi: 0, oct: 3 }, 'LDb': { semi: 1, oct: 3 }, 'LD': { semi: 2, oct: 3 },
  'LEb': { semi: 3, oct: 3 }, 'LE': { semi: 4, oct: 3 }, 'LF': { semi: 5, oct: 3 },
  'LGb': { semi: 6, oct: 2 }, 'LG': { semi: 7, oct: 2 }, 'LAb': { semi: 8, oct: 2 },
  'LA': { semi: 9, oct: 2 }, 'LBb': { semi: 10, oct: 2 }, 'LB': { semi: 11, oct: 2 },
  'LLF': { semi: 5, oct: 2 }
};

// 🛠️ [정사각형 그리드 가이드 스타일]: 가로 세로 대칭 비율 유지 및 전 디바이스 고딕 통일
const BOX_STYLE = {
  container: { 
  width: '100vw', 
  minHeight: '100vh',
  backgroundColor: '#050a14', 
  color: '#ffffff', 
  display: 'flex', 
  flexDirection: 'column', 
  alignItems: 'center',
  justifyContent: 'flex-start',
  boxSizing: 'border-box',
  overflowX: 'hidden',
  overflowY: 'auto',
  padding: '2vh 2vw',
  // 👇 모든 디바이스에서 'Noto Sans' 웹폰트 한 가지만 강제 고정 사용!
  fontFamily: '"Noto Sans KR", sans-serif'
},
  contentWrapper: { 
    width: '100%', 
    maxWidth: '1200px', 
    display: 'flex', 
    flexDirection: 'column', 
    justifyContent: 'space-between', 
    alignItems: 'center',
    minHeight: '96vh',
    boxSizing: 'border-box',
    gap: '2vh'
  },
  selectBox: { 
    background: '#1e293b', color: '#60a5fa', border: '2px solid #334155', borderRadius: '14px', 
    padding: '6px 16px', 
    fontSize: 'calc(14px + 0.4vmin)', 
    fontWeight: '600', outline: 'none',
    fontFamily: 'inherit'
  },
  micBtn: { 
    borderRadius: '14px', color: 'white', fontWeight: 'bold', cursor: 'pointer', border: 'none', display: 'flex', alignItems: 'center', gap: '10px', 
    fontSize: 'calc(14px + 0.4vmin)', fontFamily: 'inherit'
  },
  settingsBtn: { 
    backgroundColor: '#1f2937', color: 'white', borderRadius: '14px', cursor: 'pointer', border: '1px solid #374151', display: 'flex', alignItems: 'center', gap: '10px', 
    fontSize: 'calc(14px + 0.4vmin)', fontFamily: 'inherit'
  },
  circleBtn: { 
    backgroundColor: '#4f46e5', color: 'white', borderRadius: '14px', cursor: 'pointer', border: 'none', fontWeight: 'bold', display: 'flex', alignItems: 'center', 
    fontSize: 'calc(14px + 0.4vmin)', fontFamily: 'inherit'
  },
  gridContainer: { display: 'flex', gap: '10px', padding: '4px 0', width: '100%', justifyContent: 'space-between', marginBottom: '10px', boxSizing: 'border-box' },
  holeNumber: { 
    width: '7.4vw',
    maxWidth: '80px',
    height: '54px', 
    border: '2px solid #475569', 
    borderRadius: '14px', 
    display: 'flex', 
    alignItems: 'center', 
    justifyContent: 'center', 
    fontWeight: '600', 
    fontSize: '24px', 
    color: '#94a3b8', 
    backgroundColor: '#1e293b', 
    margin: '6px 0', 
    userSelect: 'none', 
    flexShrink: 0,
    fontFamily: 'inherit'
  }
};

const TUNING_LAYOUTS = {
    'Richter': {
      blow: [0x00, 0x04, 0x07, 0x0C, 0x10, 0x13, 0x18, 0x1C, 0x1F, 0x24],
      draw: [0x02, 0x07, 0x0B, 0x0E, 0x11, 0x15, 0x17, 0x1A, 0x1D, 0x21],
      topSpecials: [
        [3, null, null, null], [8, null, null, null], [12, null, null, null], [15, null, null, null], [18, null, null, null], [22, null, null, null], [null, null, null, null], [27, null, null, null], [30, null, null, null], [35, 46, null, null]
      ],
      bottomSpecials: [
        [1, null, null], [6, 5, null], [10, 9, 8], [13, null, null], [null, null, null], [20, null, null], [25, null, null], [29, null, null], [32, null, null], [37, null, null]
      ]
    },
    'Country': {
      blow: [0x00, 0x04, 0x07, 0x0C, 0x10, 0x13, 0x18, 0x1C, 0x1F, 0x24],
      draw: [0x02, 0x07, 0x0B, 0x0E, 0x12, 0x15, 0x17, 0x1A, 0x1D, 0x21],
      topSpecials: [
        [3, null, null, null], [8, null, null, null], [12, null, null, null], [15, null, null, null], [19, null, null, null], [22, null, null, null], [null, null, null, null], [27, null, null, null], [30, null, null, null], [35, 46, null, null]
      ],
      bottomSpecials: [
        [1, null, null], [6, 5, null], [10, 9, 8], [13, null, null], [17, null, null], [20, null, null], [25, null, null], [29, null, null], [32, null, null], [37, null, null]
      ]
    },
    'Melody Maker': {
      blow: [0x00, 0x04, 0x09, 0x0C, 0x10, 0x13, 0x18, 0x1C, 0x1F, 0x24],
      draw: [0x02, 0x07, 0x0B, 0x0E, 0x12, 0x15, 0x17, 0x1A, 0x1E, 0x21],
      topSpecials: [
        [3, null, null, null], [8, null, null, null], [12, null, null, null], [15, null, null, null], [19, null, null, null], [22, null, null, null], [null, null, null, null], [27, null, null, null], [null, null, null, null], [35, 34, null, null]
      ],
      bottomSpecials: [
        [1, null, null], [6, 5, null], [10, null, null], [13, null, null], [17, null, null], [20, null, null], [25, null, null], [29, null, null], [32, null, null], [37, null, null]
      ]
    },
    'Natural Minor': {
      blow: [0x00, 0x03, 0x07, 0x0C, 0x0F, 0x13, 0x18, 0x1B, 0x1F, 0x24],
      draw: [0x02, 0x07, 0x0A, 0x0E, 0x11, 0x15, 0x16, 0x1A, 0x1D, 0x21],
      topSpecials: [
        [3, null, null, null], [8, null, null, null], [11, null, null, null], [15, null, null, null], [18, null, null, null], [22, null, null, null], [23, null, null, null], [null, null, null, null], [30, null, null, null], [35, 34, null, null]
      ],
      bottomSpecials: [
        [1, null, null], [18, 17, 16], [9, 8, null], [13, null, null], [16, null, null], [20, null, null], [25, null, null], [28, null, null], [32, null, null], [37, null, null]
      ]
    },
    'Harmonic': {
      blow: [0x00, 0x03, 0x07, 0x0C, 0x0F, 0x13, 0x18, 0x1B, 0x1F, 0x24],
      draw: [0x02, 0x07, 0x0B, 0x0E, 0x11, 0x14, 0x17, 0x1A, 0x1D, 0x20],
      topSpecials: [
        [15, null, null, null], [20, null, null, null], [24, null, null, null], [27, null, null, null], [30, null, null, null], [33, null, null, null], [null, null, null, null], [null, null, null, null], [42, null, null, null], [47, 46, 45, null]
      ],
      bottomSpecials: [
        [13, null, null], [18, 17, 16], [22, 21, 20], [25, null, null], [28, null, null], [null, null, null], [25, null, null], [28, null, null], [32, null, null], [37, null, null]
      ]
    },
    'Paddy Richter': {
      blow: [0x00, 0x04, 0x09, 0x0C, 0x10, 0x13, 0x18, 0x1C, 0x1F, 0x24],
      draw: [0x02, 0x07, 0x0B, 0x0E, 0x11, 0x15, 0x17, 0x1A, 0x1D, 0x21],
      topSpecials: [
        [3, null, null, null], [8, null, null, null], [12, null, null, null], [15, null, null, null], [18, null, null, null], [22, null, null, null], [null, null, null, null], [27, null, null, null], [30, null, null, null], [35, 34, null, null]
      ],
      bottomSpecials: [
        [1, null, null], [6, 5, null], [10, null, null], [13, null, null], [null, null, null], [20, null, null], [22, null, null], [29, null, null], [32, null, null], [37, null, null]
      ]
    }
  };

function App({ activeMode, onGoHome }) {
  // -----------------------------------------------------------------------
  // 🅰️ 다이아토닉 전용 독립 상태 필드
  // -----------------------------------------------------------------------
  const [dCurrentKey, setDCurrentKey] = useState('C');
  const [dIsLowKey, setDIsLowKey] = useState(false);
  const [dSelectedTuning, setDSelectedTuning] = useState('Richter');
  const [dScaleRootKey, setDScaleRootKey] = useState('C');
  const [dSelectedScale, setDSelectedScale] = useState('Major / Ionian');
  const [dBaseFreq, setDBaseFreq] = useState(442);
  const [dTolerance, setDTolerance] = useState(10);

  // -----------------------------------------------------------------------
  // 🅱️ 크로마틱 전용 독립 상태 필드
  // -----------------------------------------------------------------------
  const [cCurrentKey, setCCurrentKey] = useState('C');
  const [cIsLowKey, setCIsLowKey] = useState(false); // 👈 독립 보존 상태 정상 주입
  const [cSelectedTuning, setCSelectedTuning] = useState('Standard');
  const [cScaleRootKey, setCScaleRootKey] = useState('C');
  const [cSelectedScale, setCSelectedScale] = useState('Major / Ionian');
  const [cBaseFreq, setCBaseFreq] = useState(440);
  const [cTolerance, setCTolerance] = useState(10);

  // -----------------------------------------------------------------------
  // 🔄 활성화된 모드(Diatonic / Chromatic)에 따른 런타임 변수 마스터 바인딩
  // -----------------------------------------------------------------------
  const isChrom = activeMode === 'chromatic';
  
  const currentKey = isChrom ? cCurrentKey : dCurrentKey;
  const isLowKey = isChrom ? cIsLowKey : dIsLowKey; 
  const selectedTuning = isChrom ? cSelectedTuning : dSelectedTuning;
  const scaleRootKey = isChrom ? cScaleRootKey : dScaleRootKey;
  const selectedScale = isChrom ? cSelectedScale : dSelectedScale;
  const baseFreq = isChrom ? cBaseFreq : dBaseFreq;
  const tolerance = isChrom ? cTolerance : dTolerance;

  const setCurrentKey = isChrom ? setCCurrentKey : setDCurrentKey;
  const setIsLowKey = isChrom ? setCIsLowKey : setDIsLowKey;
  const setSelectedTuning = isChrom ? setCSelectedTuning : setDSelectedTuning;
  const setScaleRootKey = isChrom ? setCScaleRootKey : setDScaleRootKey;
  const setSelectedScale = isChrom ? setCSelectedScale : setDSelectedScale;
  const setBaseFreq = isChrom ? setCBaseFreq : setDBaseFreq;
  const setTolerance = isChrom ? setCTolerance : setDTolerance;

  // -----------------------------------------------------------------------
  // 🎛️ 오디오 공통 하드웨어 및 신규 기능 독립 상태 제어 필드
  // -----------------------------------------------------------------------
  const [activeNote, setActiveNote] = useState(null);
  const [centsOff, setCentsOff] = useState(0);
  const [isListening, setIsListening] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [/* eslint-disable-next-line no-unused-vars */ fileName, setFileName] = useState("No file");
  const [showOverbanding, /* eslint-disable-next-line no-unused-vars */ setShowOverbanding] = useState(true);

  // 🎯 [오타 전면 세척 및 완치] 신규 기획 기능 스위칭 세트 바인딩 완료
  const [countdown, setCountdown] = useState(null); 
  const [useScaleHighlight, setUseScaleHighlight] = useState(false);
  const [sensitivityReduction, setSensitivityReduction] = useState(0);

  // 배킹 트랙 속도 및 반음 키 전조 제어용 상태
  const [playbackRate, setPlaybackRate] = useState(1.0);
  const [pitchKeyOffset, setPitchKeyOffset] = useState(0);

  // 볼륨 및 공간계 설정 상태
  const [mrVolume, setMrVolume] = useState(0.4);
  const [micVolume, setMicVolume] = useState(0.8);
  const [synthVolume, setSynthVolume] = useState(0.5);
  const [useReverb, setUseReverb] = useState(true);
  const [reverbMode, setReverbMode] = useState('standard');
  const [reverbWet, setReverbWet] = useState(0.2);

  // 녹음 트랙 미디어 관리 상태
  const [recordedUrl, setRecordedUrl] = useState(null);
  const [isRecording, setIsRecording] = useState(false);
  const [isRecordedPlaying, setIsRecordedPlaying] = useState(false);

  // 오디오 그래프 Refs
  const analyser = useRef(null);
  const synth = useRef(null);
  const trackPlayer = useRef(null);
  const shifter = useRef(null);
  const recorder = useRef(null);
  const mixedBus = useRef(null);
  const mrGain = useRef(null);
  const micGain = useRef(null);
  const synthGain = useRef(null);
  const micInput = useRef(null);
  const stdVerb = useRef(null);
  const springVerb = useRef(null);
  const springSlap = useRef(null);
  const toneFilter = useRef(null);
  const isListeningRef = useRef(false);
  const animationFrameRef = useRef(null);
  const audioPlaybackRef = useRef(null);

    // =========================================================================
  // 🎯 [참조 에러 완치] 실시간 전조 핸들러, 튜닝 레이아웃 및 화성학 연산 엔진 체인
  // =========================================================================
  
  // 1. 설정창 내부 스위치 토글 및 하프 키 변경 전조 마스터 핸들러 선언
  const handleHarpKeyChange = (newKey) => {
    setCurrentKey(newKey);
    const targetRootKey = newKey.replace('L', '').replace('High ', '');
    setScaleRootKey(targetRootKey);            
    setSelectedScale('Major / Ionian');        
  };

  // 2. 가상돔 고속 라우팅 스위칭용 함수 정의
  const navigateToCircle = () => {
    window.location.hash = '#/circle-of-fifths';
  };

  // 3. 다이아토닉 튜닝 동적 바인딩 가드 락
  const ACTIVE_LAYOUT = TUNING_LAYOUTS[selectedTuning] || TUNING_LAYOUTS[selectedTuning.replace(' Minor', '')] || TUNING_LAYOUTS['Richter'];

  // 4. 실시간 화성학 스케일 연산 엔진 
  const baseNoteNames = ["C", "Db", "D", "Eb", "E", "F", "Gb", "G", "Ab", "A", "Bb", "B"];
  const scaleDefinitions = {
    'Major / Ionian': "0,2,4,5,7,9,11,12",
    'Dorian': "0,2,3,5,7,9,10,12",
    'Phrygian': "0,1,3,5,7,8,10,12",
    'Lydian': "0,2,4,6,7,9,11,12",
    'Mixolydian': "0,2,4,5,7,9,10,12",
    'Aeolian / Natural Minor': "0,2,3,5,7,8,10,12",
    'Harmonic Minor': "0,2,3,5,7,8,11,12", 
    'Locrian': "0,1,3,5,6,8,10,12",
    'Major Pentatonic': "0,2,4,7,9,12",
    'Major Blues': "0,2,3,4,7,9,12",
    'Minor Pentatonic': "0,3,5,7,10,12",
    'Minor Blues': "0,3,5,6,7,10,12"
  };

  const calculateScaleNotes = () => {
    const rootIndex = baseNoteNames.indexOf(scaleRootKey);
    if (rootIndex === -1) return [];
    const offsetString = scaleDefinitions[selectedScale] || "0,2,4,5,7,9,11,12";
    const offsets = offsetString.split(',').map(num => parseInt(num, 10));
    return offsets.map(offset => {
      const targetIndex = (rootIndex + offset) % 12;
      return baseNoteNames[targetIndex];
    });
  };

  const scaleNotesResult = calculateScaleNotes();
  // =========================================================================


  // 🎯 하울링 0% 차단 + 마이크 독립 레코더 파이프라인 그래프 구축
  useEffect(() => {
    const limiter = new Tone.Limiter(-1).toDestination();
    const recordLimiter = new Tone.Limiter(-1.5);
    mixedBus.current = new Tone.Gain(1).connect(recordLimiter);

    recorder.current = new Tone.Recorder();
    recordLimiter.connect(recorder.current);

    mrGain.current = new Tone.Gain(mrVolume);
    shifter.current = new Tone.PitchShift(pitchKeyOffset);
    shifter.current.connect(mrGain.current);
    mrGain.current.connect(limiter);
    mrGain.current.connect(mixedBus.current);

    stdVerb.current = new Tone.Reverb({ decay: 2.8, wet: 1.0 });
    springVerb.current = new Tone.Reverb({ decay: 3.8, wet: 1.0 });
    springSlap.current = new Tone.FeedbackDelay({ delayTime: "32n", feedback: 0.2, wet: 0.5 });
    toneFilter.current = new Tone.Filter(3500, "highpass");

    springSlap.current.chain(toneFilter.current, springVerb.current);
    stdVerb.current.connect(mixedBus.current);
    springVerb.current.connect(mixedBus.current);

    micGain.current = new Tone.Gain(micVolume);
    micGain.current.connect(mixedBus.current); 
    micGain.current.connect(stdVerb.current);
    micGain.current.connect(springSlap.current);

    synthGain.current = new Tone.Gain(synthVolume).connect(limiter);
    synthGain.current.connect(mixedBus.current);

    return () => {
      cancelAnimationFrame(animationFrameRef.current);
      synth.current?.dispose();
      trackPlayer.current?.dispose();
      shifter.current?.dispose();
      recorder.current?.dispose();
      mrGain.current?.dispose();
      micGain.current?.dispose();
      synthGain.current?.dispose();
      micInput.current?.dispose();
      stdVerb.current?.dispose();
      springVerb.current?.dispose();
      springSlap.current?.dispose();
      toneFilter.current?.dispose();
      mixedBus.current?.dispose();
      limiter.dispose();
      recordLimiter.dispose();
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    if (!stdVerb.current || !springVerb.current || !springSlap.current) return;
    const activeWet = useReverb ? reverbWet : 0;
    if (reverbMode === 'standard') {
      stdVerb.current.wet.rampTo(activeWet, 0.1);
      springVerb.current.wet.rampTo(0, 0.1);
      springSlap.current.wet.rampTo(0, 0.1);
    } else {
      stdVerb.current.wet.rampTo(0, 0.1);
      springVerb.current.wet.rampTo(activeWet, 0.1);
      springSlap.current.wet.rampTo(activeWet * 0.5, 0.1);
    }
  }, [useReverb, reverbMode, reverbWet]);

  useEffect(() => { if (mrGain.current) mrGain.current.gain.rampTo(mrVolume, 0.1); }, [mrVolume]);
  useEffect(() => { if (micGain.current) micGain.current.gain.rampTo(micVolume, 0.1); }, [micVolume]);
  useEffect(() => { if (synthGain.current) synthGain.current.gain.rampTo(synthVolume, 0.1); }, [synthVolume]);

  useEffect(() => {
    if (trackPlayer.current) {
      trackPlayer.current.playbackRate = playbackRate;
    }
  }, [playbackRate]);

  useEffect(() => {
    if (shifter.current) {
      shifter.current.pitch = pitchKeyOffset;
    }
  }, [pitchKeyOffset]);

  // 🔄 다이아토닉 및 크로마틱 키 오프셋을 공통 흡수하여 절대 계명을 계산하는 마스터 함수
  const getNoteName = (semi) => {
    if (semi === null) return null;
    const names = ["C", "Db", "D", "Eb", "E", "F", "Gb", "G", "Ab", "A", "Bb", "B"];
    
    // 크로마틱 모드일 경우 표준 옥타브 매핑, 다이아토닉일 경우 저음키 분기
    const keyData = isChrom 
      ? (standardKeys[cCurrentKey] || { semi: 0, oct: 4 })
      : (isLowKey ? (lowKeys[currentKey] || { semi: 0, oct: 3 }) : (standardKeys[currentKey] || { semi: 0, oct: 4 }));
      
    const absoluteSemi = semi + keyData.semi + (keyData.oct * 12);
    return names[((absoluteSemi % 12) + 12) % 12] + Math.floor(absoluteSemi / 12);
  };

  const handleNoteStart = async (note) => {
    if (!note) return;
    if (Tone.context.state !== 'running') await Tone.start();
    if (!synth.current) {
      synth.current = new Tone.MonoSynth({ oscillator: { type: "triangle8" } }).connect(synthGain.current);
    }
    synth.current.triggerAttack(note);
    setActiveNote(note);
  };

  const handleNoteStop = () => {
    if (synth.current) synth.current.triggerRelease();
    if (!isListeningRef.current) setActiveNote(null);
  };
  function autoCorrelate(buf, sampleRate) {
    let SIZE = buf.length, rms = 0;
    for (let i = 0; i < SIZE; i++) rms += buf[i] * buf[i];
    if (Math.sqrt(rms / SIZE) < 0.0004) return -1;

    let r1 = 0, r2 = SIZE - 1, thres = 0.04; 
    for (let i = 0; i < SIZE / 2; i++) if (Math.abs(buf[i]) < thres) { r1 = i; break; }
    for (let i = 1; i < SIZE / 2; i++) if (Math.abs(buf[SIZE - i]) < thres) { r2 = SIZE - i; break; }
    const sliced = buf.slice(r1, r2);
    if (sliced.length === 0) return -1;

    let c = new Array(sliced.length).fill(0);
    for (let i = 0; i < sliced.length; i++) {
      for (let j = 0; j < sliced.length - i; j++) c[i] = c[i] + sliced[j] * sliced[j + i];
    }
    
    let d = 0; while (c[d] > c[d + 1]) d++;
    let maxval = -1, maxpos = -1;
    for (let i = d; i < sliced.length; i++) {
      if (c[i] > maxval) { maxval = c[i]; maxpos = i; }
    }
    if (maxpos === -1 || maxpos === 0) return -1;
    return sampleRate / maxpos;
  }

  const startMic = async () => {
    try {
      if (Tone.context.state !== 'running') await Tone.start();

      if (!micInput.current) {
        micInput.current = new Tone.UserMedia();
        await micInput.current.open();
        
        analyser.current = Tone.getContext().createAnalyser();
        analyser.current.fftSize = 512; 
        
        micInput.current.connect(analyser.current);
        micInput.current.connect(micGain.current);
      }

      setIsListening(true);
      isListeningRef.current = true;

      const updateLoop = () => {
        if (!analyser.current || !isListeningRef.current) return;
        const buf = new Float32Array(analyser.current.fftSize);
        analyser.current.getFloatTimeDomainData(buf);

        // 🎯 [실시간 감도 감소 필터 엔진]: 세팅창 선택 %에 따라 노이즈 문턱값(RMS) 한계선을 동적으로 상향
        // 기본 0% 감소 = 0.0004 (ppp 피아니시모 초고감도 순정 상태)
        // 최대 40% 감소 = 0.0004 * 1.4 = 0.00056 (주변 잡음을 강하게 억제하고 확실한 연주음만 패스)
        const baseThreshold = 0.0004;
        const dynamicThreshold = baseThreshold * (1 + (sensitivityReduction / 100));

        // 진폭의 실시간 RMS(제곱평균제곱근) 수치 계산
        let SIZE = buf.length, rms = 0;
        for (let i = 0; i < SIZE; i++) rms += buf[i] * buf[i];
        
        // 동적 계산된 진폭 문턱값보다 작은 미세 소리나 주변 노이즈는 음정 분석 루프를 통과하지 못하게 사전 차단(Lock)
        if (Math.sqrt(rms / SIZE) < dynamicThreshold) {
          if (!synth.current || synth.current.envelope.value === 0) {
            setActiveNote(null);
          }
          animationFrameRef.current = requestAnimationFrame(updateLoop);
          return; // 👈 한계값 미달 시 아래의 무거운 주파수 계산을 수행하지 않고 다음 프레임으로 즉시 토스
        }

        // -------------------------------------------------------------------
        // 🎼 기존 오토코릴레이션 주파수 환산 및 계명 판정 본문 (순정 엄격 유지)
        // -------------------------------------------------------------------
        const freq = autoCorrelate(buf, Tone.getContext().sampleRate);

        if (freq !== -1 && freq > 120 && freq < 3800) { 
          const n = 12 * Math.log2(freq / baseFreq) + 69;
          const roundedN = Math.round(n);
          const names = ["C", "Db", "D", "Eb", "E", "F", "Gb", "G", "Ab", "A", "Bb", "B"];
          const detectedNoteName = names[roundedN % 12] + (Math.floor(roundedN / 12) - 1);

          setActiveNote(detectedNoteName);
          setCentsOff(Math.floor((n - roundedN) * 100));
        } else {
          if (!synth.current || synth.current.envelope.value === 0) {
            setActiveNote(null);
          }
        }
        animationFrameRef.current = requestAnimationFrame(updateLoop);
      };
      updateLoop();
    } catch (err) { 
      alert("Mic access denied."); 
    }
  };

  
  const stopMic = () => {
    cancelAnimationFrame(animationFrameRef.current);
    if (micInput.current) { micInput.current.close(); micInput.current = null; }
    setIsListening(false);
    isListeningRef.current = false;
    setActiveNote(null);
  };

  const handleBackingTrackLoaded = (fileUrl, name) => {
    setFileName(name);
    if (trackPlayer.current) {
      try { trackPlayer.current.dispose(); } catch (e) { console.log("Player dispose target ignored", e); }
    }
    
    const targetOutput = (shifter.current && typeof shifter.current.connect === 'function') 
      ? shifter.current 
      : Tone.getDestination();

    trackPlayer.current = new Tone.Player({ 
      url: fileUrl, fadeIn: 0.1, fadeOut: 0.1, playbackRate: playbackRate 
    }).connect(targetOutput);
  };

  const toggleTrack = async () => {
    if (!trackPlayer.current) return alert("Upload MR file first!");
    await Tone.start();
    if (isPlaying) { 
      trackPlayer.current.stop(); 
      setIsPlaying(false); 
    } else { 
      trackPlayer.current.start(); 
      setIsPlaying(true); 
    }
  };

  const toggleRecording = async () => {
    await Tone.start();
    if (!isRecording) {
      // 🔴 [녹음 전 카운트다운 및 1K 비프 톤 발진 프로세스 트리거]
      setRecordedUrl(null);
      
      // 1. 1000Hz 주파수의 사인파(Sine) 독립 오실레이터 생성 후 출력단에 다이렉트 도킹
      const beepSynth = new Tone.Oscillator(450, "sine").toDestination();
      
      // 2. 카운트다운 실행 함수 체인 (3초 비동기 루프 엔지니어링)
      let count = 3;
      setCountdown(count);
      
      // 첫 번째 1K 톤 0.5초 즉시 재생 시작 및 마감 예약
      beepSynth.start().stop("+0.5");

      const intervalId = setInterval(() => {
        count -= 1;
        if (count > 0) {
          setCountdown(count);
          // 2초, 1초 시점에도 정확히 0.5초씩 1kHz 비프음 동기화 발진
          const nextBeep = new Tone.Oscillator(450, "sine").toDestination();
          nextBeep.start().stop("+0.5");
        } else {
          // 카운트다운이 완결된 0초 시점 (실제 녹음 시작)
          clearInterval(intervalId);
          setCountdown(null); // 카운트다운 그래픽 걷어내기
          
          // MR 및 마이크 게인 볼륨 주입 매칭
          if (mrGain.current && mrGain.current.gain) {
            mrGain.current.gain.setValueAtTime(mrVolume, Tone.getContext().currentTime);
          }
          if (micGain.current && micGain.current.gain) {
            const boostedMicVolume = Math.min(2.5, micVolume * 2.2); 
            micGain.current.gain.setValueAtTime(boostedMicVolume, Tone.getContext().currentTime);
          }
          
          // 최종 독립 레코더 버스 가동
          recorder.current.start();
          setIsRecording(true);
        }
      }, 1000); // 1초 간격 실시간 모니터링 기법

    } else {
      // ⏹️ [녹음 중단 시점 - 기존 순정 로직 엄격 유지]
      const recordedBlob = await recorder.current.stop();
      const blobUrl = URL.createObjectURL(recordedBlob);
      setRecordedUrl(blobUrl);
      setIsRecording(false);
      if (audioPlaybackRef.current) audioPlaybackRef.current.src = blobUrl;
    }
  };

  const toggleRecordedPlayback = () => {
    if (!recordedUrl) return alert("No recorded track found!");
    if (!audioPlaybackRef.current) {
      audioPlaybackRef.current = new Audio(recordedUrl);
      audioPlaybackRef.current.onended = () => setIsRecordedPlaying(false);
    }
    if (isRecordedPlaying) {
      audioPlaybackRef.current.pause();
      setIsRecordedPlaying(false);
    } else {
      audioPlaybackRef.current.play();
      setIsRecordedPlaying(true);
    }
  };
  return (
    <div style={BOX_STYLE.container}>
      <div style={BOX_STYLE.contentWrapper}>

        {/* 최상단 제어 툴바 (다이아토닉 10열 / 크로마틱 12열 가변 템플릿 그리드 매핑) */}
        <div style={{ 
          width: '100%', 
          display: 'grid',
          gridTemplateColumns: isChrom ? 'repeat(12, minmax(0, 1fr))' : 'repeat(10, minmax(0, 1fr))',
          gap: '1vmin',                     
          alignItems: 'center',
          marginBottom: '1vh',              
          boxSizing: 'border-box',
          flexShrink: 1,                    
          fontSize: 'calc(10px + 0.4vmin)'  
        }}>
          
          {/* 💡 [1번~3번 홀 상공 공간]: Harp Key, 5도권, 홈 이동 메뉴 킷트 매립 (3칸 공간 통합 점유) */}
          <div style={{ 
            gridColumn: 'span 3', 
            display: 'flex', 
            alignItems: 'center', 
            gap: '10px',
            width: '100%',
            boxSizing: 'border-box'
          }}>
            {/* 🏠 [신규] 최초 3대 대메뉴 화면 진입용 홈 버튼 */}
            <button 
              onClick={onGoHome}
              style={{ ...BOX_STYLE.settingsBtn, height: '45px', padding: '0 14px', display: 'flex', alignItems: 'center', justifyContent: 'center', backgroundColor: '#1e293b', borderColor: '#475569', flexShrink: 0 }}
              title="Return to Main Portal Hub"
            >
              <Home size={18} style={{ color: '#10b981' }} />
            </button>

            <span style={{ fontSize: '18px', fontWeight: '600', color: '#94a3b8', whiteSpace: 'nowrap' }}>Harp Key</span>
  
            <select 
                style={{ ...BOX_STYLE.selectBox, height: '45px', padding: '0 12px', display: 'flex', alignItems: 'center', flexShrink: 0 }} 
                value={currentKey} 
                // 🎯 크로마틱에서도 다이아토닉과 똑같이 키 변경 핸들러가 유기적으로 작동하도록 복원
                onChange={(e) => handleHarpKeyChange(e.target.value)}
            >
                {!isLowKey 
                ? Object.keys(standardKeys).map(k => <option key={k} value={k}>{k}</option>) 
                : Object.keys(lowKeys).map(k => <option key={k} value={k}>{k}</option>)
                }
            </select>
            
            {/* 5도권 이동 버튼 */}
            <button 
              onClick={navigateToCircle} 
              style={{ ...BOX_STYLE.circleBtn, height: '45px', padding: '0 14px', display: 'flex', alignItems: 'center', justifyContent: 'center', whiteSpace: 'nowrap', flexShrink: 0 }}
            >
            Circle of 5th 
            </button>
          </div>

          {/* 중간 공백 채우기용 빈 스프레드 필터 (다이아토닉은 5칸, 크로마틱은 7칸 분량 소모) */}
          {Array.from({ length: isChrom ? 7 : 5 }).map((_, bIdx) => <div key={bIdx} />)}

          {/* 🔴 [끝에서 2번째 홀 위치 도킹] 마이크 활성화 버튼 */}
          <div style={{ width: '100%', display: 'flex', justifyContent: 'center' }}>
            <button 
              onClick={isListening ? stopMic : startMic} 
              style={{ 
                ...BOX_STYLE.micBtn, 
                height: '45px', 
                width: '100%',          
                padding: 0,               
                display: 'flex', 
                alignItems: 'center', 
                justifyContent: 'center', 
                backgroundColor: isListening ? '#ef4444' : '#2563eb',
                borderRadius: '12px',
                transition: 'all 0.15s'
              }}
              title={isListening ? 'MIC ACTIVE' : 'START MIC'}
            >
              <Mic size={20} style={{ color: '#ffffff' }} />
            </button>
          </div>

          {/* ⚙️ [가장 마지막 홀 위치 도킹] 세팅 버튼 */}
          <div style={{ width: '100%', display: 'flex', justifyContent: 'center' }}>
            <button 
              onClick={() => setShowSettings(true)} 
              style={{ 
                ...BOX_STYLE.settingsBtn, 
                height: '45px', 
                width: '100%',          
                padding: 0,               
                display: 'flex', 
                alignItems: 'center', 
                justifyContent: 'center',
                borderRadius: '12px'
              }}
              title="Settings"
            >
              <Settings size={20} />
            </button>
          </div>
        </div>
        {/* ----------------------------------------------------------------------- */}
        {/* 🅰️ 다이아토닉 모드 전용 10홀 그리드 렌더링 엔진 분기 */}
        {/* ----------------------------------------------------------------------- */}
        {!isChrom && (
          <div style={{ ...BOX_STYLE.gridContainer, position: 'relative', marginTop: '0px' }}>       
            {HARP_LAYOUT.holes.map((h, i) => {
              return (
                <div key={i} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', position: 'relative', width: '7.4vw', maxWidth: '80px' }}>
                  
                  {/* 1. 상단 오버 존 스택 구역 */}
                  <div style={{ display: 'flex', flexDirection: 'column-reverse', gap: '8px', height: 'calc(29.6vw + 24px)', maxHeight: '344px', width: '100%', justifyContent: 'start', alignItems: 'center', boxSizing: 'border-box', marginBottom: '10px' }}>
                    {ACTIVE_LAYOUT.topSpecials[i]?.map((semiVal, tIdx) => (
                      <div key={tIdx} style={{ width: '100%', height: '7.4vw', maxHeight: '80px', visibility: semiVal === null ? 'hidden' : 'visible', flexShrink: 0 }}>
                        <NoteBox semi={semiVal} getNote={getNoteName} activeNote={activeNote} cents={centsOff} limit={tolerance} onStart={handleNoteStart} onStop={handleNoteStop} isBlowZone={true} holeNum={h} showOverbanding={showOverbanding} selectedTuning={selectedTuning} scaleNotesResult={scaleNotesResult} useScaleHighlight={useScaleHighlight}/>
                      </div>
                    ))}
                  </div>

                  {/* 2. 표준 블로우 행 */}
                  <div style={{ width: '100%', height: '7.4vw', maxHeight: '80px', flexShrink: 0, marginBottom: '12px' }}>
                    <NoteBox semi={ACTIVE_LAYOUT.blow[i]} getNote={getNoteName} activeNote={activeNote} cents={centsOff} limit={tolerance} onStart={handleNoteStart} onStop={handleNoteStop} showOverbanding={showOverbanding} scaleNotesResult={scaleNotesResult} useScaleHighlight={useScaleHighlight} />
                  </div>
                  
                  {/* 3. 중앙 가이드 홀 번호 행 및 스케일 칩 레이어 */}
                  <div style={{ ...BOX_STYLE.holeNumber, margin: '0 0 4px 0', position: 'relative', width: '100%' }}>
                    {h}
                    {i === 0 && (
                      <div style={{ width: '650px', display: 'flex', flexDirection: 'row', flexWrap: 'nowrap', alignItems: 'center', justifyContent: 'flex-start', gap: '14px', position: 'absolute', top: '-260px', left: '0px', zIndex: 300, backgroundColor: 'transparent', backdropFilter: 'none', border: 'none', padding: 0, boxSizing: 'border-box', pointerEvents: 'none', boxShadow: 'none', overflow: 'hidden' }}>
                        <div style={{ display: 'flex', flexDirection: 'row', flexWrap: 'nowrap', alignItems: 'center', gap: '6px', flexShrink: 0 }}>
                          <span style={{ fontSize: '18px', fontWeight: '600', color: '#60a5fa', letterSpacing: '-0.3px', whiteSpace: 'nowrap', textShadow: '0 2px 4px rgba(0,0,0,0.9)', fontFamily: 'inherit' }}>
                            {scaleRootKey} {selectedScale}
                          </span>
                          <span style={{ fontSize: '18px', color: '#475569', fontWeight: '600', letterSpacing: '0.5px', whiteSpace: 'nowrap', fontFamily: 'inherit' }}>
                            SCALE NOTES
                          </span>
                        </div>
                        <div style={{ display: 'flex', flexDirection: 'row', flexWrap: 'nowrap', alignItems: 'center', gap: '10px', flex: 1, overflowX: 'hidden' }}>
                          {scaleNotesResult.map((note, idx) => (
                            <span key={idx} style={{ fontSize: '22px', fontWeight: '600', color: idx === 0 || idx === scaleNotesResult.length - 1 ? '#60a5fa' : '#cbd5e1', textShadow: '0 2px 5px rgba(0,0,0,1)', userSelect: 'none', whiteSpace: 'nowrap', letterSpacing: '-0.5px', flexShrink: 0, fontFamily: 'inherit' }}>
                              {note}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                
                  {/* 4. 표준 드로우 행 */}
                  <div style={{ width: '100%', height: '7.4vw', maxHeight: '80px', flexShrink: 0, marginBottom: '10px' }}>
                    <NoteBox semi={ACTIVE_LAYOUT.draw[i]} getNote={getNoteName} activeNote={activeNote} cents={centsOff} limit={tolerance} onStart={handleNoteStart} onStop={handleNoteStop} showOverbanding={showOverbanding} scaleNotesResult={scaleNotesResult} useScaleHighlight={useScaleHighlight} />
                  </div>

                                   {/* 5. 하단 벤딩 존 스택 구역 */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', height: 'calc(22.2vw + 16px)', maxHeight: '256px', width: '100%', justifyContent: 'start', alignItems: 'center' }}>
                    {ACTIVE_LAYOUT.bottomSpecials[i]?.map((semiVal, sIdx) => (
                      <div key={sIdx} style={{ width: '100%', height: '7.4vw', maxHeight: '80px', visibility: semiVal === null ? 'hidden' : 'visible', flexShrink: 0 }}>
                        <NoteBox semi={semiVal} getNote={getNoteName} activeNote={activeNote} cents={centsOff} limit={tolerance} onStart={handleNoteStart} onStop={handleNoteStop} isDrawZone={true} holeNum={h} showOverbanding={showOverbanding} scaleNotesResult={scaleNotesResult} useScaleHighlight={useScaleHighlight} />
                      </div>
                    ))}
                  </div>

                  {/* 🎯 [다이아토닉 전용] 5번홀~10번홀 하단부 빈 공간 맞춤 도킹 레이어 매립 */}
                  {h === 10 && (
                    <div style={{ 
                      position: 'absolute', 
                      bottom: 'calc(-10px - 1vh)', // 👈 하단 대시보드 바로 윗선 빈 공간에 칼같이 정렬
                      right: '0px', 
                      width: 'calc(6 * 8.5vw + 50px)', // 👈 5번 홀부터 10번 홀까지의 총 너비를 자동 연산
                      maxWidth: '650px', 
                      display: 'flex', 
                      flexDirection: 'column', 
                      alignItems: 'flex-end', // 👈 정갈한 왼쪽 텍스트 라인 정렬
                      pointerEvents: 'none', 
                      zIndex: 10, 
                      fontFamily: 'inherit', 
                      lineHeight: '1.35' 
                    }}>
                      <div style={{ fontSize: 'calc(12px + 0.4vw)', minFontSize: '12px', fontWeight: '600', color: '#64748b', marginBottom: '2px' }}>
                        [ {selectedTuning.toUpperCase()} TUNING | SCALE : {selectedScale.toUpperCase()} ]
                      </div>
                      <div style={{ fontSize: 'calc(16px + 1.2vw)', minFontSize: '15px', fontWeight: '600', color: '#10b981', marginBottom: '4px', letterSpacing: '-0.3px', whiteSpace: 'nowrap' }}>
                        Diatonic Harmonica Training Center
                      </div>
                      <div style={{ color: '#475569', fontSize: 'calc(10px + 0.3vw)', minFontSize: '11px', fontWeight: '600', whiteSpace: 'nowrap' }}>
                        Copyright ⓒ 2026 CoffeeBada Lee, ChoongKoo All Rights Reserved.
                      </div>
                    </div>
                  )}

                </div>
              );
            })}
          </div>
        )}


        {/* ----------------------------------------------------------------------- */}
        {/* 🅱️ 크로마틱 모드 전용 12홀 5행 그리드 렌더링 엔진 분기 (이미지 구조 완벽 동기화) */}
        {/* ----------------------------------------------------------------------- */}
        {isChrom && (
          <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: '2vh', boxSizing: 'border-box' }}>
            
            {/* 🎯 [순수 투명 텍스트 가이드 행]: 배경 박스와 테두리를 완전 제거하여 다이아토닉과 100% 동일한 서체 감성 구현 */}
            <div style={{
              width: '100%',
              display: 'flex',
              flexDirection: 'row',
              flexWrap: 'nowrap',
              alignItems: 'center',
              justifyContent: 'flex-start',
              gap: '10px',
              padding: '8px 0',              // 👈 상하 패딩만 살려 여백을 확보하고 좌우 여백 및 배경색 철거
              backgroundColor: 'transparent', // 👈 배경색을 완전히 투명하게 비움
              border: 'none',                 // 👈 테두리 선 완전 박멸
              boxSizing: 'border-box',
              marginBottom: '1vh',            
              overflow: 'hidden',
              pointerEvents: 'none'
            }}>
              {/* [파트 1]: 박스 없이 순수하게 표출되는 [전조 키 + 스케일 종류] 라벨 */}
              <div style={{ display: 'flex', flexDirection: 'row', flexWrap: 'nowrap', alignItems: 'center', gap: '8px', flexShrink: 0 }}>
                <span style={{ fontSize: '20px', fontWeight: '600', color: '#60a5fa', letterSpacing: '-0.3px', whiteSpace: 'nowrap', textShadow: '0 2px 5px rgba(0,0,0,1)', fontFamily: 'inherit' }}>
                  {scaleRootKey} {selectedScale}
                </span>
                <span style={{ fontSize: '18px', color: '#475569', fontWeight: '600', letterSpacing: '0.5px', whiteSpace: 'nowrap', fontFamily: 'inherit' }}>
                  SCALE NOTES
                </span>
              </div>

              {/* [파트 2]: 박스 없이 순수하게 가로 한 줄로 흐르는 [화성학 구성음 알파벳] 리스트 */}
              <div style={{ display: 'flex', flexDirection: 'row', flexWrap: 'nowrap', alignItems: 'center', gap: '18px', flex: 1, overflowX: 'hidden' }}>
                {scaleNotesResult.map((note, idx) => (
                  <span 
                    key={idx} 
                    style={{ 
                      fontSize: '24px',               
                      fontWeight: '600', 
                      // 첫 음과 끝 음은 명품 하늘색, 중간음은 단정한 화이트 매칭
                      color: idx === 0 || idx === scaleNotesResult.length - 1 ? '#60a5fa' : '#cbd5e1', 
                      // 💡 배경 상자가 사라졌으므로, 뒷배경과 겹쳐도 뚫고 보이도록 강력한 그림자 후광(textShadow) 유지
                      textShadow: '0 2px 5px rgba(0,0,0,1)', 
                      userSelect: 'none', 
                      whiteSpace: 'nowrap', 
                      letterSpacing: '-0.5px', 
                      flexShrink: 0, 
                      fontFamily: 'inherit' 
                    }}
                  >
                    {note}
                  </span>
                ))}
              </div>
            </div>

            {/* 🎯 순수 12홀 5행 크로마틱 물리 자판 격자 패널 구역 */}
            <div style={{ ...BOX_STYLE.gridContainer, marginTop: '0px' }}>
              {Array.from({ length: 12 }).map((_, i) => {
                const h = i + 1;
                const targetLayout = CHROMATIC_TUNINGS[selectedTuning] || CHROMATIC_LAYOUT;
                
                const sliderBlowOffsets = targetLayout.sliderBlow;
                const standardBlowOffsets = targetLayout.blow;
                const standardDrawOffsets = targetLayout.draw;
                const sliderDrawOffsets = targetLayout.sliderDraw;

                return (
                  <div key={i} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', position: 'relative', width: '6.2vw', maxWidth: '80px' }}>
                    
                    {/* 행 1: [Slider In Blow Zone] */}
                    <div style={{ width: '100%', height: '4.2vw', maxHeight: '80px', flexShrink: 0, marginBottom: '12px' }}>
                      <NoteBox semi={sliderBlowOffsets[i]} getNote={getNoteName} activeNote={activeNote} cents={centsOff} limit={tolerance} onStart={handleNoteStart} onStop={handleNoteStop} showOverbanding={showOverbanding} scaleNotesResult={scaleNotesResult} useScaleHighlight={useScaleHighlight}/>
                    </div>

                    {/* 행 2: [Standard Blow Zone] */}
                    <div style={{ width: '100%', height: '4.2vw', maxHeight: '80px', flexShrink: 0, marginBottom: '16px' }}>
                      <NoteBox semi={standardBlowOffsets[i]} getNote={getNoteName} activeNote={activeNote} cents={centsOff} limit={tolerance} onStart={handleNoteStart} onStop={handleNoteStop} showOverbanding={showOverbanding} scaleNotesResult={scaleNotesResult} useScaleHighlight={useScaleHighlight}/>
                    </div>
                    
                    {/* 행 3: [중앙 가이드 홀 번호 행] */}
                    <div style={{ ...BOX_STYLE.holeNumber, width: '100%', height: '48px', margin: '0 0 8px 0', fontSize: '20px', color: '#94a3b8' }}>
                      {h}
                    </div>
                  
                    {/* 행 4: [Standard Draw Zone] */}
                    <div style={{ width: '100%', height: '4.2vw', maxHeight: '80px', flexShrink: 0, marginBottom: '12px' }}>
                      <NoteBox semi={standardDrawOffsets[i]} getNote={getNoteName} activeNote={activeNote} cents={centsOff} limit={tolerance} onStart={handleNoteStart} onStop={handleNoteStop} showOverbanding={showOverbanding} scaleNotesResult={scaleNotesResult} useScaleHighlight={useScaleHighlight}/>
                    </div>

                    {/* 행 5: [Slider In Draw Zone] */}
                    <div style={{ width: '100%', height: '4.2vw', maxHeight: '80px', flexShrink: 0, marginBottom: '10px' }}>
                      <NoteBox semi={sliderDrawOffsets[i]} getNote={getNoteName} activeNote={activeNote} cents={centsOff} limit={tolerance} onStart={handleNoteStart} onStop={handleNoteStop} showOverbanding={showOverbanding} scaleNotesResult={scaleNotesResult} useScaleHighlight={useScaleHighlight}/>
                    </div>

                  </div>
                );
              })}
            </div>

          </div>
        )}
        
        {/* 🎯 [크로마틱 전용] 기존 오른쪽 하단부 정렬 레이아웃 100% 엄격 고수 및 최신 스케일 모드 통합 매핑 */}
        {isChrom && (
          <div style={{ 
            width: '100%', 
            display: 'flex', 
            flexDirection: 'column', 
            alignItems: 'flex-end', // 👈 기존 사양대로 우측 정렬 유지
            pointerEvents: 'none', 
            zIndex: 10, 
            fontFamily: 'inherit', 
            lineHeight: '1.3', 
            marginTop: '1vh' 
          }}>
            {/* 다이아토닉과 완벽히 동기화된 실시간 튜닝 및 스케일 통합 디스플레이 */}
            <div style={{ fontSize: 'calc(11px + 0.4vw)', minFontSize: '13px', fontWeight: '600', color: '#64748b', marginBottom: '2px' }}>
              [ {selectedTuning.toUpperCase()} TUNING | SCALE : {selectedScale.toUpperCase()} ]
            </div>
            <div style={{ fontSize: 'calc(13px + 1.2vw)', minFontSize: '16px', fontWeight: '600', color: '#10b981', marginBottom: '6px', letterSpacing: '-0.5px', whiteSpace: 'nowrap' }}>
              Chromatic Harmonica Training Center
            </div>
                   
            <div style={{ color: '#475569', fontSize: 'calc(8px + 0.4vw)', minFontSize: '11px', fontWeight: '600', whiteSpace: 'nowrap' }}>
              Copyright ⓒ 2026 CoffeeBada Lee, ChoongKoo All Rights Reserved.
            </div>
            <div style={{ color: '#64748b', fontSize: 'calc(8px + 0.4vw)', minFontSize: '11px', fontWeight: '600', marginTop: '1px', whiteSpace: 'nowrap' }}>
              Contact : 279.lee@gmail.com
            </div>
          </div>
        )}


        {/* 오디오 대시보드 제어 구역 */}
        <div style={{ 
          display: 'flex', 
          flexDirection: 'column', 
          width: '100%', 
          gap: '1vh', 
          boxSizing: 'border-box', 
          marginTop: 'auto',                
          flexShrink: 1,                    
          paddingBottom: '2vh'
        }}>
          
          {/* 🎼 [1층 축: 배킹트랙 및 속도/피치 통합 3등분 라인] */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', width: '100%', gap: '14px', alignItems: 'center', boxSizing: 'border-box' }}>
            
            {/* 1-1. MR 업로드 및 재생 플레이어 박스 */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', backgroundColor: '#111827', padding: '8px 14px', borderRadius: '12px', border: '1px solid #1e293b', height: '48px', boxSizing: 'border-box' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', minWidth: 0, flexShrink: 0 }}>
                <BackingTrackPlayer onFileLoaded={handleBackingTrackLoaded} />
              </div>
              <button onClick={toggleTrack} style={{ ...DASHBOARD_STYLE.playBtn, height: '32px', width: '32px', padding: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                {isPlaying ? <Pause size={14} /> : <Play size={14} />}
              </button>
              <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: '2px' }}>
                <span style={DASHBOARD_STYLE.label}>MR VOL ({Math.round(mrVolume * 100)}%)</span>
                <input type="range" min="0" max="1" step="0.01" value={mrVolume} onChange={(e) => setMrVolume(parseFloat(e.target.value))} style={{ width: '100%', height: '4px' }} />
              </div>
            </div>

            {/* 1-2. SPEED 증감 버튼 컨트롤러 */}
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', backgroundColor: '#111827', padding: '6px 14px', borderRadius: '12px', border: '1px solid #1e293b', height: '48px', boxSizing: 'border-box' }}>
              <span style={{ fontSize: '13px', fontWeight: '600', color: '#94a3b8', whiteSpace: 'nowrap' }}>SPEED</span>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <button onClick={() => setPlaybackRate(prev => Math.max(0.4, parseFloat((prev - 0.05).toFixed(2))))} style={{ width: '30px', height: '30px', display: 'flex', alignItems: 'center', justifyContent: 'center', backgroundColor: '#374151', color: '#ffffff', border: 'none', borderRadius: '6px', fontSize: '16px', fontWeight: '600', cursor: 'pointer', userSelect: 'none' }}>-</button>
                <span style={{ fontSize: '14px', fontWeight: '600', color: '#60a5fa', minWidth: '48px', textAlign: 'center' }}>{playbackRate.toFixed(2)}x</span>
                <button onClick={() => setPlaybackRate(prev => Math.min(1.0, parseFloat((prev + 0.05).toFixed(2))))} style={{ width: '30px', height: '30px', display: 'flex', alignItems: 'center', justifyContent: 'center', backgroundColor: '#374151', color: '#ffffff', border: 'none', borderRadius: '6px', fontSize: '16px', fontWeight: '600', cursor: 'pointer', userSelect: 'none' }}>+</button>
                </div>
              </div>
            {/* 1-3. PITCH 증감 버튼 컨트롤러 */}
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', backgroundColor: '#111827', padding: '6px 14px', borderRadius: '12px', border: '1px solid #1e293b', height: '48px', boxSizing: 'border-box' }}>
              <span style={{ fontSize: '13px', fontWeight: '600', color: '#94a3b8', whiteSpace: 'nowrap' }}>PITCH</span>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <button onClick={() => setPitchKeyOffset(prev => Math.max(-6, prev - 1))} style={{ width: '30px', height: '30px', display: 'flex', alignItems: 'center', justifyContent: 'center', backgroundColor: '#374151', color: '#ffffff', border: 'none', borderRadius: '6px', fontSize: '16px', fontWeight: '600', cursor: 'pointer', userSelect: 'none' }}>-</button>
                <span style={{ fontSize: '14px', fontWeight: '600', color: pitchKeyOffset === 0 ? '#10b981' : (pitchKeyOffset > 0 ? '#fbbf24' : '#fb7171'), minWidth: '36px', textAlign: 'center' }}>{pitchKeyOffset > 0 ? `+${pitchKeyOffset}` : pitchKeyOffset}</span>
                <button onClick={() => setPitchKeyOffset(prev => Math.min(6, prev + 1))} style={{ width: '30px', height: '30px', display: 'flex', alignItems: 'center', justifyContent: 'center', backgroundColor: '#374151', color: '#ffffff', border: 'none', borderRadius: '6px', fontSize: '16px', fontWeight: '600', cursor: 'pointer', userSelect: 'none' }}>+</button>
                </div>
              </div>
        </div>

          {/* 🔴 [2층 축: 믹스 & 레코드 통합 3등분 라인] */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', width: '100%', gap: '14px', alignItems: 'center', boxSizing: 'border-box' }}>
            
            {/* 2-1. 믹스 & 레코딩 기능 버튼 그룹 */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', height: '48px', boxSizing: 'border-box' }}>
              <button onClick={toggleRecording} style={{ flex: 1, height: '100%', borderRadius: '10px', backgroundColor: isRecording ? '#ef4444' : '#1e293b', color: 'white', fontWeight: '600', fontSize: '11px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '4px', border: '1px solid #374151', fontFamily: 'inherit' }}>
                <div style={{ width: '6px', height: '6px', borderRadius: '50%', backgroundColor: isRecording ? '#ffffff' : '#ef4444' }} />
                {isRecording ? 'STOP' : 'RECORD'}
                </button>
                <button onClick={toggleRecordedPlayback} disabled={!recordedUrl} style={{ flex: 1.2, height: '100%', borderRadius: '10px', backgroundColor: isRecordedPlaying ? '#10b981' : '#111827', color: 'white', fontWeight: '600', fontSize: '11px', cursor: recordedUrl ? 'pointer' : 'not-allowed', opacity: recordedUrl ? 1 : 0.4, border: '1px solid #1e293b', fontFamily: 'inherit' }}>
                {isRecordedPlaying ? 'STOP' : 'PLAY'}
                </button>
                <button onClick={() => { if (!recordedUrl) return; const a = document.createElement('a'); a.href = recordedUrl; a.download = `harmonica_mix_${new Date().toISOString().slice(0,10)}.wav`; a.click(); }} disabled={!recordedUrl} style={{ flex: 1, height: '100%', borderRadius: '10px', backgroundColor: '#4b5563', color: 'white', fontWeight: '600', fontSize: '11px', cursor: recordedUrl ? 'pointer' : 'not-allowed', opacity: recordedUrl ? 1 : 0.3, border: '1px solid #4b5563', fontFamily: 'inherit' }}>
                SAVE
                </button>
                </div>

            {/* 2-2. 마이크 볼륨 제어 슬라이더 박스 */}
                <div style={{ display: 'flex', alignItems: 'center', backgroundColor: '#111827', padding: '8px 14px', borderRadius: '12px', border: '1px solid #1e293b', height: '48px', boxSizing: 'border-box' }}>
                    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '2px', minWidth: 0 }}>
                    <span style={{ ...DASHBOARD_STYLE.label, fontSize: '11px', color: '#94a3b8' }}>MIC VOL ({Math.round(micVolume * 100)}%)</span>
                    <input type="range" min="0" max="1" step="0.01" value={micVolume} onChange={(e) => { const newVol = parseFloat(e.target.value); setMicVolume(newVol); if (isRecording && micGain.current) { micGain.current.gain.setValueAtTime(newVol, Tone.getContext().currentTime); } }} style={{ width: '100%', height: '4px' }} />
                    </div>
                </div>

            {/* 2-3. 신스 볼륨 제어 슬라이더 박스 */}
                <div style={{ display: 'flex', alignItems: 'center', backgroundColor: '#111827', padding: '8px 14px', borderRadius: '12px', border: '1px solid #1e293b', height: '48px', boxSizing: 'border-box' }}>
                    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '2px', minWidth: 0 }}>
                    <span style={{ ...DASHBOARD_STYLE.label, fontSize: '11px', color: '#94a3b8' }}>SYNTH VOL ({Math.round(synthVolume * 100)}%)</span>
                    <input type="range" min="0" max="1" step="0.01" value={synthVolume} onChange={(e) => setSynthVolume(parseFloat(e.target.value))} style={{ width: '100%', height: '4px' }} />
                    </div>
                </div>
            </div>
        </div>
            
 
        {/* 통합 설정 모달창 (다이아토닉 / 크로마틱 독립 분기 스위칭 기법 탑재) */}
        {showSettings && (
          <div style={MODAL_STYLE.modalOverlay}>
            <div style={MODAL_STYLE.modalContent}>
              
              <h2 style={{ fontSize: '24px', fontWeight: '600', color: '#ffffff', marginBottom: '25px', marginTop: 0, borderBottom: '1px solid #374151', paddingBottom: '12px' }}>
                🔧 {isChrom ? 'Chromatic' : 'Diatonic'} Settings Menu
              </h2>

              {/* 1. 하프 튜닝 선택 구역 (다이아토닉과 크로마틱의 데이터 풀을 엄격하게 분리 격리) */}
              <div style={{ marginBottom: '20px' }}>
                <span style={{ fontSize: '16px', color: '#94a3b8', fontWeight: 'bold', display: 'block', marginBottom: '8px' }}>Harp Tuning 하프 튜닝</span>
                <select 
                  value={selectedTuning} 
                  onChange={(e) => setSelectedTuning(e.target.value)}
                  style={{ width: '100%', background: '#1e293b', color: '#60a5fa', border: '1px solid #374151', borderRadius: '12px', padding: '12px', fontSize: '16px', fontWeight: '600', outline: 'none', fontFamily: 'inherit' }}
                >
                  {isChrom ? (
                    // 🎯 크로마틱 전용 8대 요구 마스터 튜닝 리스트 분기 바인딩
                    ['Standard', 'Bebop', 'C6', 'C6 Bebop', 'Diminished', 'Augmented', 'Whole Tone', 'Orchestra'].map(t => (
                      <option key={t} value={t}>{t} Tuning</option>
                    ))
                  ) : (
                    // 다이아토닉 전용 6대 순정 튜닝 리스트 분기 바인딩
                    ['Richter', 'Country', 'Melody Maker', 'Natural Minor', 'Harmonic', 'Paddy Richter'].map(t => (
                      <option key={t} value={t}>
                        {t === 'Harmonic' ? 'Harmonic Minor Tuning' : (t === 'Paddy Richter' ? 'Paddy Richter Tuning' : `${t} Tuning`)}
                      </option>
                    ))
                  )}
                </select>
              </div>

              {/* 2. 스케일 키 & 3. 스케일 규칙 지정 구역 */}
              <div style={{ marginBottom: '20px', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
                <div>
                  <span style={{ fontSize: '16px', color: '#94a3b8', fontWeight: 'bold', display: 'block', marginBottom: '8px' }}>Select Scale Key 스케일 키 선택</span>
                  <select 
                    value={scaleRootKey} 
                    onChange={(e) => setScaleRootKey(e.target.value)}
                    style={{ width: '100%', background: '#1e293b', color: '#ffffff', border: '1px solid #374151', borderRadius: '12px', padding: '12px', fontSize: '16px', fontWeight: 'bold', outline: 'none', fontFamily: 'inherit' }}
                  >
                    {["C", "Db", "D", "Eb", "E", "F", "Gb", "G", "Ab", "A", "Bb", "B"].map(k => (
                      <option key={k} value={k}>{k}</option>
                    ))}
                  </select>
                </div>
                
                <div>
                  <span style={{ fontSize: '16px', color: '#94a3b8', fontWeight: 'bold', display: 'block', marginBottom: '8px' }}>Select Scale 스케일 선택</span>
                  <select 
                    value={selectedScale} 
                    onChange={(e) => setSelectedScale(e.target.value)}
                    style={{ width: '100%', background: '#1e293b', color: '#ffffff', border: '1px solid #374151', borderRadius: '12px', padding: '12px', fontSize: '16px', fontWeight: 'bold', outline: 'none', fontFamily: 'inherit' }}
                  >
                    {[
                      'Major / Ionian', 'Dorian', 'Phrygian', 'Lydian', 'Mixolydian', 
                      'Aeolian / Natural Minor', 'Harmonic Minor', 'Locrian', 'Major Pentatonic', 
                      'Major Blues', 'Minor Pentatonic', 'Minor Blues'
                    ].map(s => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* 4. Low Key Harp 선택 박스 (다이아토닉 모드일 때만 활성화 가드 작동) */}
              <div style={{ marginBottom: '22px', display: 'block' }}> {/* 🎯 display 속성을 무조건 block으로 고정 오픈 */}
                <span style={{ fontSize: '16px', color: '#94a3b8', fontWeight: 'bold', display: 'block', marginBottom: '8px' }}>Select Low Key Harp 로우키 하프 선택</span>
                <select 
                  value={isLowKey ? 'ON' : 'OFF'} 
                  onChange={(e) => {
                    const nm = e.target.value === 'ON';
                    setIsLowKey(nm);
                    setCurrentKey(nm ? 'LF' : 'C');
                    setScaleRootKey(nm ? 'F' : 'C');
                    setSelectedScale('Major / Ionian');
                  }}
                  style={{ width: '100%', background: '#1e293b', color: isLowKey ? '#10b981' : '#ffffff', border: '1px solid #374151', borderRadius: '12px', padding: '12px', fontSize: '16px', fontWeight: '600', outline: 'none', fontFamily: 'inherit' }}
                >
                  <option value="OFF" style={{ color: '#ffffff', fontWeight: 'bold' }}> Standard Harp Key Mode </option>
                  <option value="ON" style={{ color: '#10b981', fontWeight: 'bold' }}> Low Key Harp Key Mode </option>
                </select>
              </div>

              {/* 5. 기본 피치 설정 구역 */}
              <div style={{ marginBottom: '22px' }}>
                <span style={{ fontSize: '16px', color: '#94a3b8', fontWeight: 'bold', display: 'block', marginBottom: '6px' }}>Standard Pitch 표준 피치 설정 : A={baseFreq}Hz</span>
                <input type="range" min="430" max="450" step="1" value={baseFreq} onChange={(e) => setBaseFreq(parseInt(e.target.value))} style={{ width: '100%', height: '6px' }} />
              </div>

              {/* 6. 허용 오차 디테일 구역 */}
              <div style={{ marginBottom: '22px' }}>
                <span style={{ fontSize: '16px', color: '#94a3b8', fontWeight: 'bold', display: 'block', marginBottom: '8px' }}>Tolerance 튜너 허용 오차 (±{tolerance}c)</span>
                <div style={{ display: 'flex', gap: '8px' }}>
                  {['5', '10', '15', '20'].map(val => (
                    <button key={val} onClick={() => setTolerance(parseInt(val))} style={{ flex: 1, padding: '12px 0', borderRadius: '10px', border: 'none', backgroundColor: tolerance === parseInt(val) ? '#10b981' : '#374151', color: tolerance === parseInt(val) ? 'black' : 'white', fontWeight: '600', cursor: 'pointer', fontSize: '15px', fontFamily: 'inherit' }}>
                      ±{val}
                    </button>
                  ))}
                </div>
              </div>

            {/* 🎯 [신규] 튜너 감도 감소 실시간 마스터 컨트롤러 모듈 */}
              <div style={{ marginBottom: '22px' }}>
                <span style={{ fontSize: '16px', color: '#94a3b8', fontWeight: 'bold', display: 'block', marginBottom: '8px' }}>
                  Tuner Sensitivity Reduction 튜너 감도 감소 제어
                </span>
                <div style={{ display: 'flex', gap: '6px' }}>
                  {['0', '10', '20', '30', '40'].map(val => {
                    const numVal = parseInt(val, 10);
                    const isSelected = sensitivityReduction === numVal;
                    return (
                      <button 
                        key={val} 
                        onClick={() => setSensitivityReduction(numVal)} 
                        style={{ 
                          flex: 1, 
                          padding: '12px 0', 
                          borderRadius: '10px', 
                          border: 'none', 
                          // 현재 선택된 감소율은 강렬한 블루 테마 하이라이팅, 0%는 스탠다드 기본 상태 표기
                          backgroundColor: isSelected ? '#2563eb' : '#374151', 
                          color: 'white', 
                          fontWeight: '600', 
                          cursor: 'pointer', 
                          fontSize: '14px',
                          fontFamily: 'inherit',
                          transition: 'all 0.15s'
                        }}
                      >
                        {numVal === 0 ? '현재 상태 (기본)' : `-${numVal}%`}
                      </button>
                    );
                  })}
                </div>
                <span style={{ fontSize: '12px', color: '#475569', fontWeight: 'bold', display: 'block', marginTop: '6px' }}>
                  * 주변 소음이 심하거나 마이크가 너무 민감할 때 감도를 감소시키면 하모니카 음정만 깨끗하게 잡아냅니다.
                </span>
              </div>  

{/* 🎯 [신규] 스케일 노트 하이라이트 활성화 제어 스위치 모듈 */}
              <div style={{ marginBottom: '22px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px' }}>
                  <div>
                    <span style={{ fontSize: '16px', color: '#94a3b8', fontWeight: 'bold', display: 'block', marginBottom: '2px' }}>Scale Notes Highlight 스케일 노트 하이라이트</span>
                    <span style={{ fontSize: '13px', color: '#475569', fontWeight: 'bold' }}>선택된 스케일 음정을 노란색 글씨로 시각화합니다.</span>
                  </div>
                  
                  {/* ON/OFF 토글 인라인 제어 킷트 */}
                  <div style={{ display: 'flex', backgroundColor: '#111827', padding: '4px', borderRadius: '10px', border: '1px solid #374151', flexShrink: 0 }}>
                    <button 
                      onClick={() => setUseScaleHighlight(false)} 
                      style={{ padding: '6px 14px', backgroundColor: !useScaleHighlight ? '#ef4444' : 'transparent', border: 'none', color: !useScaleHighlight ? 'white' : '#64748b', borderRadius: '8px', fontWeight: '600', fontSize: '12px', cursor: 'pointer', transition: 'all 0.15s', fontFamily: 'inherit' }}
                    >
                      OFF (기본)
                    </button>
                    <button 
                      onClick={() => setUseScaleHighlight(true)} 
                      style={{ padding: '6px 14px', marginLeft: '4px', backgroundColor: useScaleHighlight ? '#10b981' : 'transparent', border: 'none', color: useScaleHighlight ? 'black' : '#64748b', borderRadius: '8px', fontWeight: '600', fontSize: '12px', cursor: 'pointer', transition: 'all 0.15s', fontFamily: 'inherit' }}
                    >
                      ON 활성화
                    </button>
                  </div>
                </div>
              </div>

              {/* 7. 공간계 조절 구역 */}
              <div style={{ marginBottom: '25px', padding: '18px', backgroundColor: '#1f2937', borderRadius: '14px', border: '1px solid #374151' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', gap: '10px', flexWrap: 'nowrap' }}>
                  <span style={{ fontSize: '16px', color: '#94a3b8', fontWeight: 'bold', whiteSpace: 'nowrap' }}>Reverb Master Control 리버브 설정</span>
                  <div style={{ display: 'flex', backgroundColor: '#111827', padding: '4px', borderRadius: '10px', border: '1px solid #374151' }}>
                    <button onClick={() => setUseReverb(!useReverb)} style={{ padding: '6px 14px', backgroundColor: useReverb ? '#10b981' : '#ef4444', border: 'none', color: useReverb ? 'black' : 'white', borderRadius: '8px', fontWeight: '600', fontSize: '12px', cursor: 'pointer', transition: 'all 0.15s', fontFamily: 'inherit' }}>{useReverb ? 'ON' : 'OFF'}</button>
                    <button onClick={() => useReverb && setReverbMode('standard')} disabled={!useReverb} style={{ padding: '6px 12px', marginLeft: '4px', backgroundColor: useReverb && reverbMode === 'standard' ? '#2563eb' : 'transparent', border: 'none', color: useReverb && reverbMode === 'standard' ? 'white' : '#64748b', borderRadius: '8px', fontWeight: 'bold', fontSize: '12px', cursor: useReverb ? 'pointer' : 'not-allowed', opacity: useReverb ? 1 : 0.3, transition: 'all 0.15s', fontFamily: 'inherit' }}>STANDARD</button>
                    <button onClick={() => useReverb && setReverbMode('spring')} disabled={!useReverb} style={{ padding: '6px 12px', marginLeft: '4px', backgroundColor: useReverb && reverbMode === 'spring' ? '#2563eb' : 'transparent', border: 'none', color: useReverb && reverbMode === 'spring' ? 'white' : '#64748b', borderRadius: '8px', fontWeight: 'bold', fontSize: '12px', cursor: useReverb ? 'pointer' : 'not-allowed', opacity: useReverb ? 1 : 0.3, transition: 'all 0.15s', fontFamily: 'inherit' }}>SPRING</button>
                  </div>
                </div>
                <div style={{ borderTop: '1px solid #374151', paddingTop: '14px', marginTop: '10px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
                    <span style={{ fontSize: '15px', color: '#94a3b8', fontWeight: 'bold' }}>Reverb Amount 리버브 효과량(Wet Level)</span>
                    <span style={{ fontSize: '15px', color: '#10b981', fontWeight: '600' }}>{Math.round(reverbWet * 100)}%</span>
                  </div>
                  <input type="range" min="0" max="1" step="0.05" value={reverbWet} onChange={(e) => setReverbWet(parseFloat(e.target.value))} disabled={!useReverb} style={{ width: '100%', height: '6px', cursor: useReverb ? 'pointer' : 'not-allowed', opacity: useReverb ? 1 : 0.4 }} />
                </div>
              </div>

                            {/* 리버브 셋팅창 내부 저장 버튼 구역 */}
              <button onClick={() => setShowSettings(false)} style={{ ...MODAL_STYLE.saveBtn, fontSize: '20px', padding: '18px' }}>
                SAVE & CLOSE
              </button>
            </div>
          </div>
        )}

        {/* 🎯 [완벽 매립] 녹음 시작 전 화면 정중앙 3, 2, 1 초거대 입체 카운트다운 팝업 오버레이 */}
        {countdown !== null && (
          <div style={{
            position: 'fixed',
            top: 0, left: 0, right: 0, bottom: 0,
            backgroundColor: 'rgba(5, 10, 20, 0.88)', 
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 9999, 
            pointerEvents: 'auto',
            fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, sans-serif'
          }}>
            <div style={{
              fontSize: 'calc(80px + 12vw)', 
              fontWeight: '600',
              color: countdown === 3 ? '#ef4444' : (countdown === 2 ? '#eab308' : '#10b981'), 
              textShadow: '0 10px 40px rgba(0,0,0,0.9), 0 0 80px rgba(255,255,255,0.15)', 
              userSelect: 'none'
            }}>
              {countdown}
            </div>
            <span style={{
              fontSize: '24px',
              fontWeight: '600',
              color: '#94a3b8',
              marginTop: '20px',
              letterSpacing: '2px',
              textShadow: '0 2px 4px rgba(0,0,0,0.8)'
            }}>
              PREPARING RECORD...
            </span>
          </div>
        )}

      </div> {/* 👈 BOX_STYLE.contentWrapper 마감 */}
    </div>   /* 👈 BOX_STYLE.container 마감 */
  );
}


// 🎯 기존 NoteBox 컴포넌트 구조 고수 (전 기기 고딕 지정 및 마우스 드래그 물림 파란 블록 원천 봉쇄CSS 유지)
function NoteBox({ semi, getNote, activeNote, cents, limit, onStart, onStop, isBlowZone, isDrawZone, isTopBb, holeNum, showOverbanding, selectedTuning, scaleNotesResult, useScaleHighlight }) {
  const noteName = getNote(semi);
  if (semi === null || !noteName) return <div style={{ width: '100%', height: '100%', margin: '3px 0' }}></div>;
  const isActive = activeNote === noteName;
  const displayLabel = noteName.replace(/\d+/g, '');
  const safeCents = Math.max(-limit, Math.min(limit, cents));
  const indicatorLeft = 50 + (safeCents / limit) * 40;
  let bgColor = '#1e293b'; 
  let borderStyle = '1px solid #334155';

  if (isActive) { 
    bgColor = Math.abs(cents) <= limit ? '#22c55e' : (cents > limit ? '#eab308' : '#ef4444'); 
  } else { 
    if (isTopBb) bgColor = '#93c5fd'; 
    else if (isBlowZone) {
      if ((selectedTuning === 'Natural Minor' || selectedTuning === 'Harmonic' || selectedTuning === 'Harmonic Minor') && holeNum === 7) { bgColor = '#93c5fd'; } 
      else if (holeNum >= 8 && holeNum <= 10) { bgColor = '#93c5fd'; } 
      else { bgColor = '#fca5a5'; }
    }
    else if (isDrawZone) bgColor = (holeNum >= 7 && holeNum <= 10) ? '#f59e0b' : '#93c5fd'; 
  }

  // 🎯 [교정 완결] 세팅창 락스위치(useScaleHighlight)와 연동되어 작동하는 하이라이팅 반전 엔진
  const isScaleComponent = scaleNotesResult && scaleNotesResult.includes(displayLabel);
  
  let textColor = 'white';
  // 온오프 마스터 권한이 ON(true) 상태일 때만 노란색으로 반전 발진 작동
  if (useScaleHighlight && !isActive && isScaleComponent) {
    textColor = '#facc15';
  }

  return (
    <div 
      style={{ 
        width: '100%', height: '100%', margin: '3px 0', borderRadius: '14px', border: borderStyle, backgroundColor: bgColor, 
        display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'relative', overflow: 'hidden', cursor: 'pointer', 
        userSelect: 'none', WebkitUserSelect: 'none', MozUserSelect: 'none', msUserSelect: 'none'
      }} 
      onMouseDown={() => onStart(noteName)} onMouseUp={onStop} onMouseLeave={onStop} onTouchStart={() => onStart(noteName)} onTouchEnd={onStop}
    >
      <span style={{ 
        fontWeight: '600',              // 🎯 세미 볼드(600)로 최적화하여 뭉개짐 원천 해결
        fontSize: '22px',               // 모던한 스케일 감각에 맞춘 크기 조율
        color: textColor, 
        zIndex: 10, 
        userSelect: 'none', 
        pointerEvents: 'none',
        letterSpacing: '-0.2px',        // 글자 자간을 미세하게 압축하여 가독성 증폭
        textShadow: '0 1px 3px rgba(0,0,0,0.8)'
      }}>
        {displayLabel}
      </span>
      {isActive && <div style={{ position: 'absolute', left: `${indicatorLeft}%`, width: '4px', height: '100%', backgroundColor: 'rgba(255,255,255,0.9)', zIndex: 5 }} />}
    </div>
  );
}


// =========================================================================
// 🎯 [15단계] 5도권 서클 트레이닝 룸 (NewFeaturePage) 핵심 알고리즘 제어 구역
// =========================================================================
function NewFeaturePage({ onRouteClick }) {
  const [rotationAngle, setRotationAngle] = useState(0);
  const [activeIndex, setActiveIndex] = useState(0);
  const [displayMode, setDisplayMode] = useState('harmonica'); 
  const [isDragging, setIsDragging] = useState(false);
  const [hoveredIdx, setHoveredIdx] = useState(null);

  const mainWrapperRef = useRef(null);
  const dragStartAngle = useRef(0);
  const baseRotationOnDragStart = useRef(0);

  // 💡 휠 크기 대비 각 요소가 배치되어야 할 화성학적 % 위치 비율
  const majorCircleRadius = 40;    
  const minorCircleRadius = 27;    
  const staffCircleRadius = 54;    
  const romanCircleRadius = 46;    
  const positionCircleRadius = 33; 

  const currentSelectedKey = keysCircleData[activeIndex];

  const getKeyByOffsetIndex = (offsetSlotCount) => {
    return keysCircleData[(activeIndex + offsetSlotCount + 12) % 12];
  };

  const rotateWheelToKey = (item) => {
    const targetBaseAngle = item.angle;
    let currentNormalized = rotationAngle % 360;
    let diff = (-targetBaseAngle - currentNormalized) % 360;
    if (diff > 180) diff -= 360; if (diff < -180) diff += 360;
    const finalAngle = rotationAngle + diff;
    setRotationAngle(finalAngle);
    
    const exactSnappedIndex = (Math.round(-finalAngle / 30) % 12 + 12) % 12;
    setActiveIndex(exactSnappedIndex);
  };

  const getMouseAngle = (clientX, clientY) => {
    if (!mainWrapperRef.current) return 0;
    const rect = mainWrapperRef.current.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2; 
    const centerY = rect.top + rect.height / 2;
    let angle = Math.atan2(clientY - centerY, clientX - centerX) * (180 / Math.PI) + 90;
    if (angle < 0) angle += 360; 
    return angle;
  };

  const onDragStart = (e) => {
    if (e.target.tagName === 'BUTTON') return;
    
    const isTouch = e.type.startsWith('touch');
    const clientX = isTouch ? (e.touches && e.touches[0] ? e.touches[0].clientX : e.clientX) : e.clientX;
    const clientY = isTouch ? (e.touches && e.touches[0] ? e.touches[0].clientY : e.clientY) : e.clientY;
    
    setIsDragging(true);
    dragStartAngle.current = getMouseAngle(clientX, clientY);
    baseRotationOnDragStart.current = rotationAngle;
  };
  useEffect(() => {
    const onDragMove = (e) => {
      if (!isDragging) return;
      if (e.cancelable) e.preventDefault(); 

      const isTouch = e.type.startsWith('touch');
      const touchObj = isTouch ? (e.touches && e.touches[0] ? e.touches[0] : (e.changedTouches && e.changedTouches[0] ? e.changedTouches[0] : null)) : null;
      
      const clientX = isTouch ? (touchObj ? touchObj.clientX : e.clientX) : e.clientX;
      const clientY = isTouch ? (touchObj ? touchObj.clientY : e.clientY) : e.clientY;
      
      let angleDifference = getMouseAngle(clientX, clientY) - dragStartAngle.current;
      if (angleDifference > 180) angleDifference -= 360; if (angleDifference < -180) angleDifference += 360;
      const nextAngle = baseRotationOnDragStart.current + angleDifference;
      setRotationAngle(nextAngle);
      
      const currentSnappedIndex = (Math.round(-nextAngle / 30) % 12 + 12) % 12;
      setActiveIndex(currentSnappedIndex);
    };

    const onDragEnd = () => {
      if (!isDragging) return; 
      setIsDragging(false);
      const targetSnapAngle = Math.round(rotationAngle / 30) * 30;
      setRotationAngle(targetSnapAngle);
      
      const finalCalculatedIndex = (Math.round(-targetSnapAngle / 30) % 12 + 12) % 12;
      setActiveIndex(finalCalculatedIndex);
    };

    if (isDragging) {
      window.addEventListener('mousemove', onDragMove); 
      window.addEventListener('mouseup', onDragEnd);
      window.addEventListener('touchmove', onDragMove, { passive: false }); 
      window.addEventListener('touchend', onDragEnd);
    }
    return () => {
      window.removeEventListener('mousemove', onDragMove); 
      window.removeEventListener('mouseup', onDragEnd);
      window.removeEventListener('touchmove', onDragMove); 
      window.removeEventListener('touchend', onDragEnd);
    };
  }, [isDragging, rotationAngle]);

  const toggleDisplayMode = () => setDisplayMode(prev => (prev === 'harmonica' ? 'song' : 'harmonica'));

  return (
    <div style={CIRCLE_STYLE.container}>
      {/* 🎯 [정밀 패치] 창 닫기 버튼을 휠 왼쪽 안전 여백 구역으로 고정 이동하여 겹침 간섭 현상 원천 배제 */}
      <div style={{ position: 'absolute', top: '4vh', left: '4vw', zIndex: 5000, display: 'flex', flexDirection: 'column', gap: '10px' }}>
        <button onClick={onRouteClick} style={{ ...BOX_STYLE.settingsBtn, padding: '12px 20px', fontSize: 'calc(11px + 0.4vmin)', fontWeight: 'bold', backgroundColor: '#1f2937', borderColor: '#ef4444', color: '#f87171', boxShadow: '0 4px 15px rgba(0,0,0,0.5)', whiteSpace: 'nowrap' }} onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#374151'} onMouseLeave={(e) => e.currentTarget.style.backgroundColor = '#1f2937'}>
          Home
        </button>
      </div>

      <div ref={mainWrapperRef} style={CIRCLE_STYLE.circleWrapper} onMouseDown={onDragStart} onTouchStart={onDragStart}>
        <div style={CIRCLE_STYLE.rotatableWheel(rotationAngle, isDragging)}>
          <div style={CIRCLE_STYLE.wheelBg}></div>
          <div style={CIRCLE_STYLE.innerMask}></div>
          
          <div style={CIRCLE_STYLE.textLayerWrapper}>
            {keysCircleData.map((item) => {
              const rad = ((item.angle - 90) * Math.PI) / 180;
              const cos = Math.cos(rad); 
              const sin = Math.sin(rad);
              const isTopActiveSlot = item.idx === activeIndex;
              const displayMajorLabel = (displayMode === 'song' && isTopActiveSlot) ? `${item.major} Maj / ${item.major}m` : item.major;
              const isMinorHidden = (displayMode === 'song' && isTopActiveSlot);

              return (
                <React.Fragment key={item.idx}>
                  <button style={{ ...CIRCLE_STYLE.nodeSectorBtn, ...CIRCLE_STYLE.btnStyleMaj, width: (displayMode === 'song' && isTopActiveSlot) ? '250px' : '70px', borderRadius: (displayMode === 'song' && isTopActiveSlot) ? '20px' : '50%', left: `calc(50% + ${majorCircleRadius * cos}%)`, top: `calc(50% + ${majorCircleRadius * sin}%)`, transform: `translate(-50%, -50%) rotate(${-rotationAngle}deg)`, whiteSpace: 'nowrap', zIndex: isTopActiveSlot ? 50 : 12 }} onMouseEnter={() => setHoveredIdx(item.idx)} onMouseLeave={() => setHoveredIdx(null)} onClick={(e) => { e.stopPropagation(); rotateWheelToKey(item); }}>
                    {displayMajorLabel}
                  </button>
                  <button style={{ ...CIRCLE_STYLE.nodeSectorBtn, ...CIRCLE_STYLE.btnStyleMin, left: `calc(50% + ${minorCircleRadius * cos}%)`, top: `calc(50% + ${minorCircleRadius * sin}%)`, transform: `translate(-50%, -50%) rotate(${-rotationAngle}deg)`, display: isMinorHidden ? 'none' : 'flex' }} onMouseEnter={() => setHoveredIdx(item.idx)} onMouseLeave={() => setHoveredIdx(null)} onClick={(e) => { e.stopPropagation(); rotateWheelToKey(item); }}>
                    {item.minor}
                  </button>
                  <div style={{ ...CIRCLE_STYLE.signatureTextBadge(hoveredIdx === item.idx ? 1 : 0, item.type === 'sharp', item.type === 'flat'), left: `calc(50% + ${staffCircleRadius * cos}%)`, top: `calc(50% + ${staffCircleRadius * sin}%)`, transform: `translate(-50%, -50%) rotate(${-rotationAngle}deg)` }}>
                    {item.displaySig}
                  </div>
                </React.Fragment>
              );
            })}
          </div>
        </div>
        {/* 크기가 줄어들어도 작은 원(Center Core)이 화면 정중앙에 완벽한 대칭을 유지 */}
        <div style={{ ...CIRCLE_STYLE.centerCore, left: '50%', top: '50%', transform: 'translate(-50%, -50%)' }}>
          <div style={CIRCLE_STYLE.coreCenterContent}>
            <span style={{ fontSize: 'calc(16px + 0.5vmin)', fontWeight: 'bold', marginBottom: '2px', color: displayMode === 'harmonica' ? '#ef4444' : '#00a8ff', whiteSpace: 'nowrap' }}>
              {displayMode === 'harmonica' ? 'Harp Key' : 'Song Key'}
            </span>
            <span style={{ fontWeight: '600', fontSize: 'calc(16px + 1.6vmin)', color: '#3b82f6', whiteSpace: 'nowrap', lineHeight: '1.15', display: 'block', textAlign: 'center' }}>
              {displayMode === 'harmonica' ? (
                currentSelectedKey.major
              ) : (
                <>
                  {currentSelectedKey.major} Maj
                  <br />
                  {currentSelectedKey.major}m
                </>
              )}
            </span>
          </div>

          {/* 🎯 [잘림 현상 완치] 카피라이트 텍스트가 바깥 원 테두리에 가려 끊기지 않도록 가이드 패스 및 viewBox 완벽 확장 */}
          <svg style={CIRCLE_STYLE.staticCurvedSvgOverlay} viewBox="0 0 184 184">
            <defs>
              <path id="core-top-path" d="M 22,92 A 70,70 0 1,1 162,92" />
              <path id="core-bottom-path" d="M 12,92 A 80,80 0 0,0 172,92" /> 
            </defs>
            <text fontSize="16px" fontWeight="900" fill="#f59e0b" fontFamily="system-ui, -apple-system, sans-serif">
              <textPath href="#core-top-path" startOffset="50%" textAnchor="middle">The Circle of Fifths</textPath>
            </text>
            <text fontSize="10.5px" fontWeight="bold" fill="#94a3b8" letterSpacing="-0.2px" fontFamily="system-ui, -apple-system, sans-serif">
              <textPath href="#core-bottom-path" startOffset="50%" textAnchor="middle">Copyright©2026 Coffeebada All Rights Reserved</textPath>
            </text>
          </svg>
        </div>

        <div style={CIRCLE_STYLE.staticOverlayLayer}>
          {romanDegrees.map((degree, dIdx) => (
            <div key={dIdx} style={{ ...CIRCLE_STYLE.romanDegreeBadge, left: `calc(50% + ${romanCircleRadius * Math.cos((degree.angle - 90) * Math.PI / 180)}%)`, top: `calc(50% + ${romanCircleRadius * Math.sin((degree.angle - 90) * Math.PI / 180)}%)`, transform: 'translate(-50%, -50%)', filter: 'drop-shadow(0px 3px 3px rgba(0, 0, 0, 0.85))', willChange: 'transform' }}>
              {degree.text}
            </div>
          ))}
          {fixedPositionLabels.map((pos, pIdx) => {
            const targetAngle = displayMode === 'harmonica' ? pos.harmonicaAngle : pos.songAngle;
            return (
              <div key={pIdx} style={{ ...CIRCLE_STYLE.staticFixedPositionBadge, left: `calc(50% + ${positionCircleRadius * Math.cos((targetAngle - 90) * Math.PI / 180)}%)`, top: `calc(50% + ${positionCircleRadius * Math.sin((targetAngle - 90) * Math.PI / 180)}%)`, transform: 'translate(-50%, -50%)' }}>
                {pos.text}
              </div>
            );
          })}
        </div>
      </div>

      <div style={CIRCLE_STYLE.tablePanel}>
        <div style={CIRCLE_STYLE.clickablePanelTitle} onClick={toggleDisplayMode}>
          <span style={{ fontWeight: '600', color: '#ffffff' }}>{displayMode === 'harmonica' ? 'Harmonica Key' : 'Song Key'}</span>
          <span style={CIRCLE_STYLE.dynamicTitleValue(displayMode === 'harmonica')}>
            {displayMode === 'harmonica' ? currentSelectedKey.major : `${currentSelectedKey.major} Maj / ${currentSelectedKey.major}m`}
          </span>
        </div>
        <table style={CIRCLE_STYLE.table}>
          <thead>
            <tr>
              <th colSpan="3" style={{ ...CIRCLE_STYLE.thTd, ...CIRCLE_STYLE.headerTheme(displayMode === 'harmonica') }}>
                {displayMode === 'harmonica' ? 'Song Key' : 'Harp Key'}
              </th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td rowSpan="3" style={{ ...CIRCLE_STYLE.thTd, ...CIRCLE_STYLE.bgGray, width: '20%' }}>Major</td>
              <td style={{ ...CIRCLE_STYLE.thTd, width: '55%', fontSize: '15px', textAlign: 'left' }}>1st Position / Ionian Mode</td>
              <td style={{ ...CIRCLE_STYLE.thTd, fontWeight: 'bold', color: '#cbd5e1', width: '25%' }}>{getKeyByOffsetIndex(0).major}</td>
            </tr>
            <tr>
              <td style={{ ...CIRCLE_STYLE.thTd, fontSize: '15px', textAlign: 'left' }}>2nd Position / Mixolydian Mode</td>
              <td style={{ ...CIRCLE_STYLE.thTd, fontWeight: 'bold' }}>{displayMode === 'harmonica' ? getKeyByOffsetIndex(1).major : getKeyByOffsetIndex(-1).major}</td>
            </tr>
            <tr>
              <td style={{ ...CIRCLE_STYLE.thTd, fontSize: '15px', textAlign: 'left' }}>12th Position / Lydian Mode</td>
              <td style={{ ...CIRCLE_STYLE.thTd, fontWeight: 'bold' }}>{displayMode === 'harmonica' ? getKeyByOffsetIndex(-1).major : getKeyByOffsetIndex(1).major}</td>
            </tr>
            <tr>
              <td rowSpan="3" style={{ ...CIRCLE_STYLE.thTd, ...CIRCLE_STYLE.bgGray }}>minor</td>
              <td style={{ ...CIRCLE_STYLE.thTd, fontSize: '15px', textAlign: 'left' }}>3rd Position / Dorian Mode</td>
              <td style={{ ...CIRCLE_STYLE.thTd, fontWeight: 'bold', color: '#fb923c' }}>
                {displayMode === 'harmonica' ? `${getKeyByOffsetIndex(2).major}m` : getKeyByOffsetIndex(-2).major}
              </td>
            </tr>
            <tr>
              <td style={{ ...CIRCLE_STYLE.thTd, fontSize: '15px', textAlign: 'left' }}>4th Position / Aeolian Mode</td>
              <td style={{ ...CIRCLE_STYLE.thTd, fontWeight: 'bold', color: '#fb923c' }}>
                {displayMode === 'harmonica' ? `${getKeyByOffsetIndex(3).major}m` : getKeyByOffsetIndex(-3).major}
              </td>
            </tr>
            <tr>
              <td style={{ ...CIRCLE_STYLE.thTd, fontSize: '15px', textAlign: 'left' }}>5th Position / Phrygian Mode</td>
              <td style={{ ...CIRCLE_STYLE.thTd, fontWeight: 'bold', color: '#fb923c' }}>
                {displayMode === 'harmonica' ? `${getKeyByOffsetIndex(4).major}m` : getKeyByOffsetIndex(-4).major}
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}

// =========================================================================
// 🎯 [교정 완결] 그래픽 요소 완전 배제형 텍스트 중심 3대 파트 마스터 사용 설명서
// =========================================================================
function AppGuidePage({ onRouteClick }) {
  const gStyle = {
    wrapper: { width: '100vw', minHeight: '100vh', backgroundColor: '#050a14', color: '#cbd5e1', display: 'flex', flexDirection: 'column', alignItems: 'center', boxSizing: 'border-box', fontFamily: '"Noto Sans KR", sans-serif', padding: '4vh 4vw', overflowY: 'auto' },
    content: { width: '100%', maxWidth: '800px', backgroundColor: '#111827', border: '1px solid #1e293b', borderRadius: '28px', padding: '45px', boxSizing: 'border-box', boxShadow: '0 20px 40px rgba(0,0,0,0.4)' },
    header: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #334155', paddingBottom: '20px', marginBottom: '35px' },
    mainTitle: { fontSize: '26px', fontWeight: '700', color: '#10b981', margin: 0 },
    backBtn: { backgroundColor: '#1f2937', color: '#f87171', border: '1px solid #ef4444', borderRadius: '12px', padding: '10px 18px', fontSize: '14px', fontWeight: '600', cursor: 'pointer', transition: 'all 0.15s' },
    sectionBox: { width: '100%', marginBottom: '40px', borderBottom: '1px solid #1e293b', paddingBottom: '35px' },
    secTitle: { fontSize: '20px', fontWeight: '700', color: '#60a5fa', marginBottom: '16px', borderLeft: '4px solid #2563eb', paddingLeft: '12px' },
    subGroup: { marginBottom: '18px', paddingLeft: '4px' },
    subTitle: { fontSize: '15px', fontWeight: '700', color: '#f8fafc', marginBottom: '6px', display: 'flex', alignItems: 'center', gap: '6px' },
    text: { fontSize: '14px', color: '#94a3b8', lineHeight: '1.8', margin: '0 0 6px 0' },
    boldText: { color: '#ffffff', fontWeight: '600' }
  };

  return (
    <div style={gStyle.wrapper}>
      <div style={gStyle.content}>
        <div style={gStyle.header}>
          <h2 style={gStyle.mainTitle}>📖 하모니카 트레이닝 센터 소개</h2>
          <button onClick={onRouteClick} style={gStyle.backBtn} onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#374151'} onMouseLeave={(e) => e.currentTarget.style.backgroundColor = '#1f2937'}>
          🚪 나가기 EXIT
          </button>
        </div>
        {/* 🗺️ 1파트: 기본 화면 편 명세 */}
        <div style={gStyle.rowCard}>
          <div>
            <h3 style={gStyle.secTitle}> 하모니카 마스터 트레이닝 센터 </h3>
                <div style={gStyle.subTitle}>• 하나의 앱으로 다이아토닉 하모니카와 크로매틱 하모니카 트레이닝이 가능 </div>
                <div style={gStyle.subTitle}>• 다양한 키의 하모니카를 지원하며, 로우키와 하이키 모두 설정해 사용 가능 </div>
                <div style={gStyle.subTitle}>• 다이아토닉 하모니카와 크로매틱 하모니카의 다양한 튜닝모드 설정 가능 </div>
                <div style={gStyle.subTitle}>• 다양한 스케일 모드를 지원하며 스케일 노트를 학습하며 트레이닝 가능 </div>
                <div style={gStyle.subTitle}>• 내장 미디음원을 통해 음정 사각형을 눌러 선택한 음정의 청음이 가능 </div>
            <h3 style={gStyle.secTitle}> 리얼타임 정밀 듀얼 튜닝 센서 </h3>
                <div style={gStyle.subTitle}>• 정밀한 인티케이터 튜너 센서를 사용해 음정 연습 트레이닝에 최적화 </div>
                <div style={gStyle.subTitle}>• 컬러를 통해 음정의 정밀도를 시각적으로 인지가 가능한 트레이닝을 지원 </div>
                <div style={gStyle.subTitle}>• 튜너의 정확도를 위해 표준음정 설정 "A4 =  Hz" 기능 설정 가능 </div>
                <div style={gStyle.subTitle}>• 음정 허용 수치의 폭을 단계별로 지정하여 단계별 트레이닝이 가능 </div>
                <div style={gStyle.subTitle}>• 마이크의 민감도를 조정해 불필요한 수음을 조정 가능 </div>
            <h3 style={gStyle.secTitle}> 배킹트랙과 하모니카 연주 실시간 믹스 녹음기능 </h3>
                <div style={gStyle.subTitle}>• 배킹트랙을 선택해 재생 속도 조절이 가능하고 키 배킹트랙의 키 조정이 가능 </div>
                <div style={gStyle.subTitle}>• 배킹트랙과 마이크의 녹음 음량 크기 설정이 가능 </div>
                <div style={gStyle.subTitle}>• 배킹트랙을 플레이 하면서 하모니카 연주를 믹스해 녹음하는 기능 </div>
                <div style={gStyle.subTitle}>• 녹음한 파일을 바로 확인해 들어 볼 수 있으며, 저장 및 배포 가능 </div>
                <div style={gStyle.subTitle}>• 다양한 스케일 모드를 지원하며 스케일 노트를 학습하며 트레이닝 가능 </div>
            <h3 style={gStyle.secTitle}> Help & Tutorial </h3>
                <div style={gStyle.subTitle}> https://sites.google.com/view/allofharp</div>
            <h3 style={gStyle.secTitle}> Contact </h3>
                <div style={gStyle.subTitle}> 279.lee@gmail.com </div>
             </div>
        </div>  
        
        {/* 🔒 순정 하단 저작권 텍스트 및 정갈한 가로 1줄 마감선 */}
        <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', borderTop: '1px solid #1e293b', paddingTop: '20px', marginTop: '10px', width: '100%' }}>
          <div style={{ fontSize: '12px', color: '#475569', fontWeight: 'bold', textAlign: 'center' }}>
            Diatonic & Chromatic Harmonica Training Center Manual • Ver 1.0.0
          </div>
        </div>

      </div>
    </div>
  );
}
