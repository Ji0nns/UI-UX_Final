// 자주 쓰는 화면 요소를 찾습니다.
function get(id) {
    return document.getElementById(id);
}
let topic = get("topic");
let opinion = get("opinion");
let step = "write";
let posts = [];
let draftKey = "gyeyang.draft";
let boardKey = "gyeyang.board";

// 임시 글과 게시판은 서로 다른 이름으로 저장합니다.
function keepDraft() {
    let draft = {
        topic: topic.value,
        text: opinion.value,
        step: step,
        error: get("error").textContent
    };
    try {
        sessionStorage.setItem(draftKey, JSON.stringify(draft));
        get("status").textContent = "이 탭에 임시 보관 중입니다. 새로고침해도 이어 쓸 수 있습니다.";
        get("warning").textContent = "";
    } catch {
        get("status").textContent = "";
        get("warning").textContent = "임시 보관할 수 없습니다. 새로고침 전에 글을 복사해 두세요.";
    }
}

function showStep() {
    get("stage").textContent = "1 / 3 · 입력";
    if (step === "review") get("stage").textContent = "2 / 3 · 확인";
    if (step === "done") get("stage").textContent = "3 / 3 · 완료";
    get("write").hidden = step !== "write";
    get("review").hidden = step !== "review";
    get("done").hidden = step !== "done";
    get("reset").hidden = step === "done";
    get("count").textContent = opinion.value.trim().length + " / 100";
    get("category").textContent = topic.value;
    get("preview").textContent = opinion.value.trim();
}

function moveToForm() {
    if (step === "write") topic.focus();
    if (step === "review") get("review-title").focus();
    if (step === "done") get("done-title").focus();
    get("input").scrollIntoView();
}

function changed() {
    get("error").textContent = "";
    showStep();
    keepDraft();
}
topic.addEventListener("change", changed);
opinion.addEventListener("input", changed);

function checkText() {
    let text = opinion.value.trim();
    if (topic.value === "") return "의견 주제를 선택해 주세요.";
    if (text === "") return "의견을 입력해 주세요.";
    if (text.length < 5 || text.length > 100) return "의견을 5~100자로 고쳐 주세요.";
    for (let i = 0; i < posts.length; i++) {
        if (posts[i].text === text && posts[i].topic === topic.value) {
            return "같은 주제에 이미 저장한 글입니다. 내용을 바꾸거나 게시판을 확인하세요.";
        }
    }
    return "";
}

get("check").addEventListener("click", function() {
    get("error").textContent = checkText();
    if (get("error").textContent === "") {
        step = "review";
        showStep();
        moveToForm();
    } else {
        if (topic.value === "") topic.focus();
        else opinion.focus();
        get("error").scrollIntoView({block: "nearest"});
    }
    keepDraft();
});

get("edit").addEventListener("click", function() {
    step = "write";
    get("error").textContent = "";
    showStep();
    keepDraft();
    moveToForm();
});

// 입력 중인 내용만 지웁니다. 이전에 저장한 의견은 남깁니다.
function clearDraft() {
    sessionStorage.removeItem(draftKey);
    topic.value = "";
    opinion.value = "";
    get("error").textContent = "";
    get("status").textContent = "";
    get("warning").textContent = "";
    get("receipt").textContent = "";
}

function startAgain() {
    try {
        clearDraft();
    } catch {
        get("warning").textContent = "임시 글 삭제에 실패했습니다. 브라우저 저장 설정을 확인하세요.";
        return;
    }
    step = "write";
    showStep();
    get("status").textContent = "새 의견을 작성하세요. 이미 저장한 글은 게시판에 남아 있습니다.";
    moveToForm();
}
get("reset").addEventListener("click", startAgain);
get("again").addEventListener("click", startAgain);

get("save").addEventListener("click", function() {
    if (step !== "review") return;
    let post = {topic: topic.value, text: opinion.value.trim(), liked: false};
    posts.push(post);
    try {
        sessionStorage.setItem(boardKey, JSON.stringify(posts));
    } catch {
        posts.pop();
        get("error").textContent = "저장하지 못했습니다. 내용을 복사해 두고 저장 설정을 확인한 뒤 다시 시도하세요.";
        return;
    }
    clearDraft();
    step = "done";
    get("filter").value = "";
    get("receipt").textContent = post.topic + " · " + post.text;
    showStep();
    showBoard();
    moveToForm();
});

// 주제에 맞는 글을 최신순으로 표시합니다.
function showBoard() {
    let list = get("opinion-list");
    list.textContent = "";
    get("feedback").textContent = "";
    let filter = get("filter").value;
    let count = 0;
    for (let i = posts.length - 1; i >= 0; i--) {
        if (filter !== "" && posts[i].topic !== filter) continue;
        count++;
        let item = document.createElement("li");
        item.tabIndex = -1;
        let title = document.createElement("strong");
        title.textContent = posts[i].topic + " · " + (i + 1) + "번";
        let text = document.createElement("p");
        text.textContent = posts[i].text;
        let button = document.createElement("button");
        button.textContent = "공감하기 (0)";
        button.setAttribute("aria-pressed", posts[i].liked);
        if (posts[i].liked) {
            button.textContent = "공감 취소 (1)";
            button.className = "liked";
        }
        button.addEventListener("click", function() {
            posts[i].liked = !posts[i].liked;
            try {
                sessionStorage.setItem(boardKey, JSON.stringify(posts));
                let position = Array.from(list.children).indexOf(item);
                showBoard();
                list.children[position].querySelector("button").focus();
            } catch {
                posts[i].liked = !posts[i].liked;
                get("feedback").textContent = "공감을 저장하지 못했습니다. 다시 시도하세요.";
            }
        });
        item.appendChild(title);
        item.appendChild(text);
        item.appendChild(button);
        list.appendChild(item);
    }
    get("total").textContent = count + "건";
    get("empty").hidden = count !== 0;
    if (posts.length === 0) {
        get("empty-title").textContent = "아직 저장한 의견이 없어요.";
        get("empty-info").textContent = "첫 의견을 작성하면 이곳에서 볼 수 있습니다.";
        get("empty-action").textContent = "의견 작성하기";
    } else if (count === 0) {
        get("empty-title").textContent = "이 주제에는 저장한 의견이 없어요.";
        get("empty-info").textContent = "다른 주제를 선택하거나 전체 의견을 확인하세요.";
        get("empty-action").textContent = "전체 의견 보기";
    }
}

get("filter").addEventListener("change", showBoard);
get("empty-action").addEventListener("click", function() {
    if (posts.length === 0) moveToForm();
    else {
        get("filter").value = "";
        showBoard();
        get("filter").focus();
    }
});
get("find").addEventListener("click", function() {
    get("filter").value = "";
    showBoard();
    let latest = get("opinion-list").firstElementChild;
    latest.focus();
    latest.scrollIntoView({block:"center"});
});

document.querySelector('a[href="#guide"]').addEventListener("click", function() {
    get("guide").open = true;
});
document.querySelectorAll('a[href="#input"]').forEach(function(link) {
    link.addEventListener("click", function(event) {
        event.preventDefault();
        if (step === "done") startAgain();
        else moveToForm();
    });
});

// 같은 탭을 새로고침하면 저장해 둔 단계와 안내를 복원합니다.
function restore() {
    try {
        let saved = sessionStorage.getItem(boardKey);
        if (saved !== null) posts = JSON.parse(saved);
        let data = sessionStorage.getItem(draftKey);
        if (data !== null) {
            let draft = JSON.parse(data);
            topic.value = draft.topic;
            opinion.value = draft.text;
            step = draft.step;
            get("error").textContent = draft.error;
            get("status").textContent = "작성 중인 의견을 복구했습니다. 내용을 이어서 작성하세요.";
            if (step === "review") {
                get("status").textContent = "저장 전 확인 화면을 복구했습니다. 수정하거나 최종 저장하세요.";
            }
        }
    } catch {
        get("warning").textContent = "저장한 내용을 불러오지 못했습니다. 브라우저 저장 설정을 확인하세요.";
    }
    showStep();
    showBoard();
    if (get("status").textContent !== "") moveToForm();
}
restore();
