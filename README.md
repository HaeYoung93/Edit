# 12월 강의 신청 사이트

GitHub Pages에서 호스팅하는 정적 신청 사이트입니다. 신청 데이터는 Supabase에 저장되고, 관리자 대시보드에서는 로그인과 데이터베이스 권한 정책을 통과한 계정만 신청 명단을 조회할 수 있습니다.

## Supabase 연결 설정

1. [Supabase](https://supabase.com/)에서 프로젝트를 만들고 **SQL Editor**에서 `supabase-schema.sql` 전체를 실행합니다.
2. 프로젝트의 **Project URL**과 **anon/publishable key**를 `config.js`의 `supabaseUrl`, `supabaseAnonKey`에 입력합니다. 브라우저 공개 키만 사용하고 `service_role` 키는 넣지 마세요.
3. Supabase **Authentication > Users**에서 관리자 이메일 계정을 생성합니다. 공개 회원가입은 활성화할 필요가 없습니다.
4. 관리자 계정의 User UID를 복사해 SQL Editor에서 다음을 실행합니다.

   ```sql
   insert into public.course_admins (user_id)
   values ('여기에-관리자-User-UID');
   ```

5. 사이트의 `?admin=1` 주소에서 위 계정으로 로그인합니다. 예: `https://사용자.github.io/저장소이름/?admin=1`

## GitHub Pages 배포

1. 이 폴더의 파일을 저장소의 최상위에 올립니다. `.github/workflows/pages.yml`도 포함합니다.
2. 저장소 **Settings > Pages**에서 **Build and deployment > Source**를 `GitHub Actions`로 선택합니다.
3. `main` 브랜치에 변경이 올라가면 Actions가 사이트 파일을 배포합니다. 배포 주소는 `https://사용자.github.io/저장소이름/`입니다.
4. 첫 배포가 끝나면 위 URL에서 신청 폼을 확인합니다. 실제 제출은 Supabase 연결과 SQL 적용 뒤에 작동합니다.

`config.js`의 Supabase URL과 anon/publishable key는 브라우저에 전달되는 공개 설정입니다. 데이터의 읽기 권한은 SQL의 Row Level Security 정책이 제어합니다. 신청자에게는 신청 시 이름, 회원번호, 연락처를 강의 신청 및 연락 목적으로 수집한다는 내용을 고지하고, 운영 목적에 맞는 보관 및 삭제 기간을 정해 주세요.

## 포함 기능

- 2026년 12월 10일, 17일, 24일 중 여러 날짜 선택
- 회원번호, 회원명, 연락처 입력 및 필수 동의 체크
- 신청 데이터 Supabase 저장
- 로그인 기반 관리자 대시보드, 날짜별 신청 인원, 접수 목록 및 CSV 내려받기
