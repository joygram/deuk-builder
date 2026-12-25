<img src="https://raw.githubusercontent.com/joygram/deuk-builder/main/assets/deuki-192.png" width="144" alt="빌드 블록을 조립하는 득이">

# DeukBuilder · 득빌더

[English](https://github.com/joygram/deuk-builder/blob/main/README.md) · **한국어**

## 왜 득빌더인가?

**개발 PC에서 빌드를 시작하고, 놀고 있는 다른 컴퓨터에 작업을 나눠 주세요.** 예를 들어 노트북에서 개발을 계속하는 동안 Linux 두 대가 웹용 Debug와 Release를 각각 만들고, Mac은 macOS 빌드를 맡을 수 있어요.

작업을 시작한 PC가 배정을 담당하고 워커마다 Node.js 서비스가 실행돼요. 별도 중앙 CI 서버나 DB를 운영할 필요가 없어요. npm 런타임 의존성도 없어요. 현재 버전은 신뢰할 수 있는 소규모 팀을 위한 실험 단계예요.

## AI 에이전트와 함께 쓰면 무엇이 달라지나요?

> 대기 중인 Linux 두 대를 찾아서 같은 커밋으로 웹용 Debug와 Release를 빌드해 줘. ZIP 두 개를 검증하고 배포는 하지 마.

[득빌더 스킬](https://github.com/joygram/deuk-builder/blob/main/skills/deuk-builder/SKILL.md)을 설치하면 AI가 워커 상태와 아키텍처를 조회하고 프로젝트에 등록된 빌드 명령을 선택할 수 있어요. Godot 작업 중 연결이 끊기면 별칭과 작업 번호로 기존 작업을 찾아 결과를 회수할 수 있어요. 완료 보고에 커밋, 결과 파일 경로, 실패한 검사를 요청해 보세요. CLI 설치만으로 기존 명령이 자동 전환되거나 배포 권한이 생기지는 않아요.

## npm으로 설치하고 첫 빌드 확인하기

Node.js 20.12 이상과 npm을 준비하세요. 패키지 이름은 [deuk-builder](https://www.npmjs.com/package/deuk-builder), 실행 명령은 `dbuilder`예요.

```sh
npm install -g deuk-builder
```

### 첫 실행

쓰기 가능한 폴더에서 실행하세요.

```sh
dbuilder --version
dbuilder demo
```

`PASS`가 나오면 임시 로컬 워커가 작업을 받아 만든 파일을 CLI가 회수하고 검증한 거예요. 데모에는 외부 워커나 인증 정보가 필요 없어요. 실제 프로젝트를 빌드하려면 아래 워커 설치 및 프로젝트 연결 절차를 진행하세요.

### Codex 스킬 설치 (선택)

```sh
dbuilder install-skill
```

기본 경로는 `~/.codex/skills/deuk-builder`예요. CODEX_HOME을 지정했다면 그 아래의 skills 폴더를 사용해요. 기존 스킬은 덮어쓰지 않아요. 새 세션에서 `$deuk-builder`를 호출하세요.

### 소스 설치와 제거

특정 버전의 패키지 파일은 [GitHub Releases](https://github.com/joygram/deuk-builder/releases)에서도 받을 수 있어요.

[소스](https://github.com/joygram/deuk-builder)를 복제한 폴더에서 Windows는 `.\install-cli.ps1`, Linux와 macOS는 `bash install-cli.sh`를 실행하세요. 두 스크립트 모두 로컬 패키지를 만들어 전역 설치해요. `npm uninstall -g deuk-builder`는 CLI만 제거하고 워커와 스킬은 유지해요.

## 어떤 경우에 유용한가요?

- **여러 머신에 독립 작업 배정** — 플랫폼별 빌드, 테스트 묶음, 웹 템플릿 변형을 병렬로 실행하고 각 머신의 캐시를 재사용해요.
- **중앙 관리가 필요한 경우** — 자동 트리거, 영구 대기열, 승인, 감사, 사용자별 격리는 기존 CI를 활용하세요.
- **한 번의 컴파일을 분산하는 경우** — 개별 C++ 소스 파일을 나누려면 컴파일 분산 도구가 적합해요. 득빌더는 작업 단위로 나눠요.

### 다른 도구와 비교

| 도구 | 작업 전달 방식 | 주요 용도 |
| --- | --- | --- |
| [Jenkins](https://www.jenkins.io/doc/book/scaling/architecting-for-scale/) | 컨트롤러가 에이전트를 관리 | 중앙 파이프라인 |
| [Buildkite](https://buildkite.com/docs/agent) | 워커가 클라우드에 작업 요청 | 자체 장비와 관리형 CI 연동 |
| [Remote Dev](https://github.com/hnewcity/remote-dev) | 스킬과 CLI에서 SSH 사용 | 소스 전송과 원격 테스트 |
| [RCH](https://github.com/Dicklesworthstone/remote_compilation_helper) | 훅과 로컬 데몬이 명령 분류 | 컴파일 자동 위임 |
| [FASTBuild](https://fastbuild.org/docs/features/distribution.html) | 공유 경로에서 워커 탐색 | 컴파일 분산 |
| DeukBuilder | 프로젝트 클라이언트에서 워커에 직접 요청 | 머신을 지정한 다단계 작업과 로컬 대시보드 |

제품 간 성능 비교 실측은 아직 없어요.

## CLI와 스킬 사용

`$deuk-builder 대기 중인 Linux 머신만 보여 줘. 작업은 시작하지 마.`처럼 요청해 보세요.

| 명령 | 기능 |
| --- | --- |
| `dbuilder run TARGET ALIAS... --dry-run` | 워커 상태와 작업 배정 미리보기. 실제 실행 시 `--dry-run`을 빼세요. |
| `dbuilder list` | 등록된 별칭 확인 |
| `dbuilder status --json` | 상태, 작업 번호, OS, 아키텍처, CPU, 가용 메모리, 커밋 조회 |
| `dbuilder dashboard` | 실행 후 http://127.0.0.1:8791 접속 |
| `dbuilder pair linux_NAME HOSTNAME` | 온라인 Tailscale Linux x64 머신에서 실행할 일회용 등록 명령 출력 |
| `dbuilder import-env 파일경로` | 기존 호스트·토큰 쌍을 새 등록 파일로 가져오기 |

등록 파일은 `~/.config/deuk-build-agent/agents.json` 또는 `BUILD_AGENTS_FILE` 경로예요. 각 별칭 아래에 host와 token을 저장해요. 포트 변경 시 양쪽의 `BUILD_AGENT_PORT`를 맞추세요. 기본값은 8790이에요.

## 워커 설치 및 프로젝트 연결

전용 Linux 또는 macOS 머신에서 저장소를 받아 `bash install.sh`를 실행하세요. Linux 사용자 서비스는 cron이 필요해요. 설치기는 Tailscale IPv4 또는 루프백에 연결해요. 직접 실행할 때는 비밀 관리 도구로 BUILD_AGENT_TOKEN을 설정한 뒤 `dbuilder serve`를 사용하세요. 기본은 루프백이며 BUILD_AGENT_HOST로 변경할 수 있어요.

- 기본 워커는 DeukPack의 미러 실행 방식을 지원해요. 임의의 프로젝트를 자동으로 빌드하지는 않아요.
- [Godot Enhanced](https://github.com/joygram/godot-enhanced/tree/main/misc/scripts)는 전용 설치기와 SCons 어댑터, 고정된 워커를 포함해요. 기존 서비스와 토큰을 유지하고 같은 포트에 중복 설치하지 마세요.
- 새 프로젝트는 [로컬 예제](https://github.com/joygram/deuk-builder/blob/main/examples/local-demo.mjs)의 `serve({ root, build })`를 참고해 소스 준비, 빌드, 결과 반환을 구현하세요. 워커는 한 번에 한 작업을 받고 경합 시 HTTP 409를 반환해요. 배정 큐는 호출 프로세스에서 동작해요. 일반 미러 실행은 Godot의 작업 재조회 기능을 제공하지 않아요.

Git 프로젝트 루트에 [deuk-builder.json](https://github.com/joygram/deuk-builder/blob/main/examples/deuk-builder.json)을 두세요. 예제는 Godot 전용이에요. 다른 프로젝트에서는 다음처럼 자체 클라이언트를 연결하세요.

```json
{
  "platform": "linux",
  "arch": "x64",
  "targets": {
    "web": [
      ["node", "tools/build.mjs", "{worker}", "{commit}", "debug"],
      ["node", "tools/build.mjs", "{worker}", "{commit}", "release"]
    ]
  }
}
```

각 배열은 **개발 PC에서 실행되는 명령과 인자**예요. 프로젝트에서 구현한 `tools/build.mjs`가 실제 워커에 작업을 전송하고 결과를 검증한 뒤 실패 시 0 이외의 코드로 종료해야 해요. 별칭과 Git HEAD는 DBUILDER_WORKER와 DBUILDER_COMMIT 환경 변수로도 제공돼요. 명령 인자에 비밀을 넣지 마세요.

```sh
dbuilder status --json
dbuilder run web linux_a linux_b --dry-run
dbuilder run web linux_a linux_b
```

별칭은 실제 등록한 이름으로 바꾸세요. 미리보기는 워커 상태와 실행 계획만 확인해요. 두 대가 비어 있으면 병렬로, 한 대면 순차 실행해요. Godot 예제는 각 머신에서 `dbuilder run editors linux_a`처럼 에디터와 C# 바인딩을 먼저 준비하세요. 기존 프로젝트 명령은 그대로 사용할 수 있어요.

## 분산 빌드와 GitHub Actions

[GitHub Actions 자체 호스팅 러너](https://docs.github.com/en/actions/concepts/runners/self-hosted-runners) 한 대가 작업을 분배할 수도 있어요. [수동 실행 예제](https://github.com/joygram/deuk-builder/blob/main/examples/github-actions.yml)를 Godot Enhanced의 `.github/workflows/`에 복사하세요. 전용 Linux 러너에 `deuk-builder` 라벨을 붙이고 Node, Python 3, SDK와 커밋에 접근할 수 있는 Linux x64 Godot 워커 두 대를 준비하세요. 신뢰하는 main에서만 실행하세요.

1. 유휴 워커 두 대를 골라 같은 커밋으로 고정해요.
2. 각 머신에서 에디터와 C# 바인딩을 준비한 뒤 Debug와 Release 웹 템플릿을 동시에 만들어요.
3. 두 ZIP의 무결성, 커밋, 로더를 검사하고 모두 통과하면 Actions 산출물로 업로드해요. 승인 절차가 있는 배포 작업을 `templates` 뒤에 연결할 수 있어요. 예제는 릴리스를 게시하지 않아요.

## 보안

암호화된 사설망과 전용 계정에서 신뢰하는 코드만 실행하세요. HTTP 토큰을 가진 사람은 워커 계정 권한으로 코드를 실행할 수 있어요. 샌드박스를 제공하지 않아요. 인터넷에 포트를 공개하지 말고 외부 PR, 개인 자격 증명, 운영 비밀을 분리하세요. 등록 파일·토큰·작업 폴더·로그는 커밋하지 마세요. [공유 러너 보안 안내](https://docs.gitlab.com/runner/security/)도 참고하세요.

## 개발

`node --test`와 `node examples/local-demo.mjs`를 실행하세요. 워커 변경을 커밋한 후 `node export-godot.mjs ../godot-enhanced`로 고정본을 갱신하고 같은 명령에 `--check`를 추가해 확인하세요. Godot 쪽에 고정본을 커밋하세요.

## DeukLab 자매 프로젝트

| 프로젝트 | 활용 방법 |
| --- | --- |
| [Agent Flow · DeukAgentFlow](https://github.com/joygram/DeukAgentFlow) | AI 코딩 에이전트의 작업 범위와 검증 기준을 티켓으로 관리해요. 빌드에 사용한 워커, 작업 번호, 검증 결과를 티켓에 남길 수 있어요. |
| [DeukPack · 득팩](https://github.com/joygram/DeukPack) | 하나의 스키마로 여러 언어의 데이터 타입을 생성해요. 선택 기능인 Linux 컴파일 검사에서 득빌더의 머신 목록을 사용해요. |
| [DeukOffice · 득오피스 VS Code 확장 (VSIX)](https://marketplace.visualstudio.com/items?itemName=deuklab.deukoffice-offline) | VS Code에서 HWP·HWPX 한글 문서, DOCX, XLSX, PPTX를 오프라인으로 편집해요. 확장 ID는 `deuklab.deukoffice-offline`이에요. |
| [Godot Enhanced (GE) · 고도 인핸스드](https://github.com/joygram/godot-enhanced) | Godot 엔진과 C# WebAssembly 내보내기 템플릿을 여러 머신에서 분산 빌드하는 실제 연동 사례예요. |

Agent Flow와 득오피스는 필요할 때 함께 사용하는 별도 도구예요. 득빌더만 설치해도 빌드를 실행할 수 있어요.

### npm 배포

[배포 워크플로](https://github.com/joygram/deuk-builder/blob/main/.github/workflows/publish.yml)는 패키지 버전과 일치하는 `vX.Y.Z` 태그가 푸시되면 테스트와 데모를 실행한 뒤 npm Trusted Publishing으로 게시해요. GitHub Actions에서 수동 실행할 때 `dry_run`을 선택하면 게시 단계를 건너뛰어요. GitHub 릴리스 첨부 파일은 별도로 관리해요.

## AI와 함께 만든 프로젝트

개발자와 OpenAI Codex가 분산 빌드 설계, 구현, 검사, AI 스킬, 한영 문서 작업을 함께 진행했어요. 기존 득이 캐릭터를 바탕으로 이미지 생성 도구를 사용해 아이콘을 만들었어요.

[라이선스](https://github.com/joygram/deuk-builder/blob/main/LICENSE.txt)
