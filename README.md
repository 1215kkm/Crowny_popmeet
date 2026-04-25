# Crowny popmeet

위치 기반 즉석 모임 앱 — 반경(원) 안에 있는 사용자에게 글을 방송하고, 손들기로 참가 신청을 받아 모임을 만드는 초심플 앱.

**핵심 플로우**

```
글 작성(반경 500m/1km/3km/5km)
  → 반경 내 사용자에게 푸시 + 목록/지도 노출
  → 손들기 (위치 재검증)
  → 주최자가 선정
  → 선정된 사람끼리 채팅방 (실시간)
  → 만남 → 평가 + (노쇼면) 경고
  → 경고 3회 누적 → 7일 정지, 신뢰도는 공개
```

## 기술 스택

- **Expo (React Native)** · **Expo Router** · **react-native-webview**
- **Kakao Maps JavaScript API** (WebView 브릿지)
- **Supabase** (Postgres + PostGIS + Auth + Realtime + Storage + Edge Functions)
- **Supabase Phone OTP** + Send SMS Hook → CoolSMS
- **Expo Notifications** + Expo Push API

## 디렉토리

```
src/
  app/                Expo Router entries
    (auth)/           phone · verify · profile-setup
    (tabs)/           index(지도) · my-posts · chats · profile
    post/             new · [id]
    room/             [id]
    review/           [postId]
  components/
    map/              KakaoMapView + WebView HTML + bridge
    post/             RadiusSlider · PostCard
    profile/          TrustBadge
  features/
    auth/             useSession · useProfile
    posts/            api · useNearbyPosts
    participations/   useRaiseHand · useDecide
    chat/             useRoomMessages · useSendMessage
  lib/                supabase · location · push · env
  types/              db.generated

supabase/
  config.toml
  migrations/         schema · RLS · RPC · triggers
  functions/          send-sms · broadcast-new-post · notify-selection
```

## 실행 전 준비

1. Supabase 프로젝트(서울 리전 권장) 생성 → URL/anon key 복사.
2. Kakao Developers에서 JavaScript 앱 키 발급. 앱 배포 도메인을 플랫폼에 등록.
3. CoolSMS(또는 Aligo) 가입 → API key / secret / 발신번호 확보.
4. `.env.example` 을 `.env.local` 로 복사하고 값 채우기.
5. `supabase db push` 로 마이그레이션 적용.
6. Edge Function 환경변수 설정:
   - `send-sms`: `COOLSMS_API_KEY`, `COOLSMS_API_SECRET`, `COOLSMS_SENDER`
   - `broadcast-new-post` / `notify-selection`: `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`
7. Supabase Dashboard → Database → Webhooks:
   - `posts` INSERT → `broadcast-new-post`
   - `participations` UPDATE → `notify-selection`
8. Auth → SMS → Send SMS Hook을 `send-sms` 함수로 연결.
9. `supabase gen types typescript --local --schema public > src/types/db.generated.ts` 실행 (프로젝트 연동 후).

## 개발

```bash
# 모바일 앱
yarn
yarn start                  # iOS/Android (Expo Go)
npx expo start --web        # 브라우저 미리보기

# 관리자 페이지 (별도 Next.js 앱)
cd admin
cp .env.example .env.local  # 같은 Supabase URL/anon key + Kakao key
npm install
npm run dev                 # http://localhost:3030
```

## 관리자 권한 부여

`profiles.role='admin'` 로 직접 셋팅:

```sql
update public.profiles set role='admin' where phone='+82..';
```

관리자 페이지 4개 화면: 개요(메트릭) / 핫 지역(지도+그리드) / 사용자(검색·정지/해제) / 경고·노쇼율.

## 검증 시나리오

1. 기기 A·B·C 세 명 가입
2. A가 3km 반경으로 글 작성 → B(반경 내) 에만 푸시/목록 노출, C(반경 밖)는 안 보임
3. B 손들기 → A가 선정 → 채팅방 자동 생성 + B에 푸시
4. A·B 실시간 채팅, C는 messages 직접 쿼리해도 RLS로 차단
5. A가 모임 종료 → review 화면에서 B에 경고 3회 누적 → B `suspended` 처리, 이후 insert 거부
