Climate Detective Adventure — Custom Sound Effects Folder (assets/sounds/)
===========================================================================

Drop any of the MP3 files listed below into this folder to automatically
override the built-in cartoon Web Audio sound engine (100% offline, no code
editing required). Any missing MP3 falls back seamlessly to the built-in
cartoon marimba / bubble-pop / card-swoosh synth.

Exact MP3 Filenames & Triggers
------------------------------
Filename               | Trigger                          | Pixabay Search Keywords (EN / ZH)
-----------------------+----------------------------------+--------------------------------------------
card_pickup.mp3        | Start dragging a factor card     | card flip / pop ui / 紙牌 拿起 / 氣泡
card_place.mp3         | Drop card onto the canvas        | wood tap / card place / 放卡 / 輕敲
card_snap.mp3          | Slot snap / port magnet lock     | ui click / pop / magnetic snap / 吸附
card_return.mp3        | Drag flat card back to hand      | whoosh / card slide / 滑動 / 收牌
link.mp3               | Create, flip (+/−) or delete link| ding / bright chime / pop / 連線 音效
ui_click.mp3           | Top bar / utility button clicks  | ui click / button pop / 按鈕 音效
mission_start.mp3      | Start / Replay Mission buttons   | game start / level start / 開始任務
check_pass.mp3         | Check ✓ all right / quiz right   | correct / success chime / 答對 音效
check_warn.mp3         | Check ✓ missing links / hint     | curious / hmm / soft notification / 提示
error.mp3              | Wrong link / wrong quiz / PIN    | cartoon boing / wrong buzzer / 錯誤 搞笑
celebrate.mp3          | Complete Stage 1–3               | level complete / win fanfare / 過關 勝利
grand_celebrate.mp3    | Complete Stage 4 (Earth Rescue)  | victory fanfare / triumph / 大勝利 慶祝
game_entry.mp3         | First entry into game (once)     | game intro / adventure theme / 開場 音效

Always Built-In (no MP3 needed):
- sliderTick: soft woody xylophone tick (throttled 95ms)
- simStart:   lively adventure marimba launch

Tips:
- You may remove the unused old link_pos.mp3 if you only want link.mp3.
- Keep files short (0.1s–0.5s for UI/cards, 1s–3s for win fanfares) for snappy iPad playback.
- Remember to keep assets/sounds/ alongside index.html when sharing offline.
