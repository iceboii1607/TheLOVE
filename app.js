import {
  auth,
  db,
  storage,
  googleProvider
} from "./firebase-config.js";


import {

  signInWithPopup,
  onAuthStateChanged,
  signOut,
  deleteUser

} from
"https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";


import {

  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  addDoc,
  query,
  where,
  orderBy,
  onSnapshot,
  serverTimestamp,
  arrayUnion,
  arrayRemove,
  limit

} from
"https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";


import {

  ref,
  uploadBytes,
  getDownloadURL

} from
"https://www.gstatic.com/firebasejs/10.12.2/firebase-storage.js";


let currentUser = null;

let myProfile = null;

let selectedAvatarFile = null;

let currentLatitude = null;

let currentLongitude = null;

let currentChatUser = null;

let unsubscribeMessages = null;


/* =========================
   DOM
========================= */

const loadingScreen =
  document.getElementById("loadingScreen");

const loginScreen =
  document.getElementById("loginScreen");

const setupScreen =
  document.getElementById("setupScreen");

const appScreen =
  document.getElementById("appScreen");


const googleLoginBtn =
  document.getElementById("googleLoginBtn");

const saveProfileBtn =
  document.getElementById("saveProfileBtn");

const avatarInput =
  document.getElementById("avatarInput");

const avatarPreview =
  document.getElementById("avatarPreview");


/* =========================
   PWA
========================= */

if ("serviceWorker" in navigator) {

  window.addEventListener("load", () => {

    navigator.serviceWorker.register("./sw.js")
      .then(() => {
        console.log("PWA Service Worker đã chạy");
      })
      .catch((error) => {
        console.error("Lỗi Service Worker:", error);
      });

  });

}


/* =========================
   SCREEN
========================= */

function hideAllScreens() {

  document
    .querySelectorAll(".screen")
    .forEach(screen => {

      screen.classList.add("hidden");

    });

}


function showScreen(screen) {

  hideAllScreens();

  screen.classList.remove("hidden");

}


/* =========================
   GOOGLE LOGIN
========================= */

googleLoginBtn.addEventListener(
  "click",
  async () => {

    try {

      googleLoginBtn.disabled = true;

      googleLoginBtn.innerText =
        "Đang đăng nhập...";


      await signInWithPopup(
        auth,
        googleProvider
      );


    } catch (error) {

      console.error(error);

      alert(
        "Không thể đăng nhập Google: " +
        error.message
      );

    } finally {

      googleLoginBtn.disabled = false;

      googleLoginBtn.innerHTML =
        "<span>G</span> Tiếp tục với Google";

    }

  }
);


/* =========================
   CHECK LOGIN
========================= */

onAuthStateChanged(
  auth,
  async (user) => {

    if (!user) {

      currentUser = null;

      showScreen(loginScreen);

      return;

    }


    currentUser = user;


    try {

      const userRef =
        doc(db, "users", user.uid);

      const userSnap =
        await getDoc(userRef);


      if (userSnap.exists()) {

        myProfile = userSnap.data();

        showScreen(appScreen);

        loadHome();

      } else {

        prepareSetup();

        showScreen(setupScreen);

      }


    } catch (error) {

      console.error(error);

      alert(
        "Không thể kiểm tra tài khoản"
      );

    }

  }
);


/* =========================
   SETUP
========================= */

function prepareSetup() {

  document
    .getElementById("displayNameInput")
    .value =
    currentUser.displayName || "";


  if (currentUser.photoURL) {

    avatarPreview.src =
      currentUser.photoURL;

  }

}


avatarInput.addEventListener(
  "change",
  () => {

    const file =
      avatarInput.files[0];

    if (!file) return;


    selectedAvatarFile = file;


    const reader =
      new FileReader();


    reader.onload = event => {

      avatarPreview.src =
        event.target.result;

    };


    reader.readAsDataURL(file);

  }
);


/* =========================
   LOCATION
========================= */

document
  .getElementById("getLocationBtn")
  .addEventListener(
    "click",
    () => {

      if (!navigator.geolocation) {

        alert(
          "Thiết bị không hỗ trợ định vị"
        );

        return;

      }


      navigator.geolocation.getCurrentPosition(

        position => {

          currentLatitude =
            position.coords.latitude;

          currentLongitude =
            position.coords.longitude;


          document
            .getElementById("locationText")
            .innerText =
            "Đã lấy vị trí thành công 📍";

        },


        error => {

          console.error(error);

          alert(
            "Bạn chưa cho phép lấy vị trí"
          );

        },

        {
          enableHighAccuracy: true,
          timeout: 10000
        }

      );

    }
  );


/* =========================
   CALCULATE AGE
========================= */

function calculateAge(birthday) {

  const birthDate =
    new Date(birthday);

  const today =
    new Date();


  let age =
    today.getFullYear() -
    birthDate.getFullYear();


  const monthDifference =
    today.getMonth() -
    birthDate.getMonth();


  if (
    monthDifference < 0 ||
    (
      monthDifference === 0 &&
      today.getDate() <
      birthDate.getDate()
    )
  ) {

    age--;

  }


  return age;

}


/* =========================
   SAVE PROFILE
========================= */

saveProfileBtn.addEventListener(
  "click",
  async () => {

    const displayName =
      document
        .getElementById("displayNameInput")
        .value
        .trim();


    const userId =
      document
        .getElementById("userIdInput")
        .value
        .trim()
        .toLowerCase();


    const birthday =
      document
        .getElementById("birthdayInput")
        .value;


    const hometown =
      document
        .getElementById("hometownInput")
        .value
        .trim();


    const gender =
      document
        .getElementById("genderInput")
        .value;


    const interestedIn =
      Array.from(
        document
          .querySelectorAll(
            ".interestedCheckbox:checked"
          )
      )
      .map(
        checkbox => checkbox.value
      );


    if (
      !displayName ||
      !userId ||
      !birthday ||
      !hometown ||
      !gender
    ) {

      alert(
        "Vui lòng nhập đầy đủ thông tin"
      );

      return;

    }


    if (!/^[a-z0-9_]{3,20}$/.test(userId)) {

      alert(
        "ID phải từ 3-20 ký tự và chỉ gồm chữ, số, dấu _"
      );

      return;

    }


    const age =
      calculateAge(birthday);


    if (age < 13) {

      alert(
        "Bạn phải đủ 13 tuổi để sử dụng"
      );

      return;

    }


    try {

      saveProfileBtn.disabled = true;

      saveProfileBtn.innerText =
        "Đang lưu...";


      /* CHECK USER ID */

      const idRef =
        doc(db, "userIds", userId);


      const idSnap =
        await getDoc(idRef);


      if (
        idSnap.exists() &&
        idSnap.data().uid !== currentUser.uid
      ) {

        alert(
          "ID này đã có người sử dụng"
        );

        return;

      }


      let avatarURL =
        currentUser.photoURL || "";


      /* UPLOAD AVATAR */

      if (selectedAvatarFile) {

        const avatarRef =
          ref(
            storage,
            `avatars/${currentUser.uid}/${Date.now()}`
          );


        await uploadBytes(
          avatarRef,
          selectedAvatarFile
        );


        avatarURL =
          await getDownloadURL(avatarRef);

      }


      const profileData = {

        uid:
          currentUser.uid,

        googleEmail:
          currentUser.email || "",

        googleName:
          currentUser.displayName || "",

        displayName,

        userId,

        birthday,

        age,

        hometown,

        gender,

        interestedIn,

        avatarURL,

        location: {

          latitude:
            currentLatitude,

          longitude:
            currentLongitude

        },

        followers: [],

        following: [],

        likes: [],

        likedBy: [],

        createdAt:
          serverTimestamp(),

        updatedAt:
          serverTimestamp()

      };


      await setDoc(
        doc(db, "users", currentUser.uid),
        profileData
      );


      await setDoc(
        idRef,
        {
          uid: currentUser.uid
        }
      );


      myProfile =
        profileData;


      showScreen(appScreen);

      loadHome();


    } catch (error) {

      console.error(error);

      alert(
        "Lỗi lưu tài khoản: " +
        error.message
      );

    } finally {

      saveProfileBtn.disabled = false;

      saveProfileBtn.innerText =
        "Hoàn thành thiết lập ❤️";

    }

  }
);


/* =========================
   NAVIGATION
========================= */

const pages =
  document.querySelectorAll(".page");


function showPage(pageId) {

  pages.forEach(page => {

    page.classList.add("hidden");

  });


  document
    .getElementById(pageId)
    .classList.remove("hidden");


  document
    .querySelectorAll(".nav-btn")
    .forEach(button => {

      button.classList.remove("active");

    });


  const activeButton =
    document.querySelector(
      `[data-page="${pageId}"]`
    );


  if (activeButton) {

    activeButton.classList.add("active");

  }


  if (pageId === "homePage") {

    loadHome();

  }


  if (pageId === "messagesPage") {

    loadChatList();

  }


  if (pageId === "followPage") {

    loadFollowing();

  }


  if (pageId === "settingsPage") {

    loadMyProfile();

  }

}


document
  .querySelectorAll(".nav-btn")
  .forEach(button => {

    button.addEventListener(
      "click",
      () => {

        showPage(
          button.dataset.page
        );

      }
    );

  });


/* =========================
   HOME
========================= */

document
  .getElementById("refreshHomeBtn")
  .addEventListener(
    "click",
    loadHome
  );


async function loadHome() {

  const userList =
    document.getElementById("userList");


  userList.innerHTML =
    "<p>Đang tải người dùng...</p>";


  try {

    const snapshot =
      await getDocs(
        collection(db, "users")
      );


    const users = [];


    snapshot.forEach(userDoc => {

      const user =
        userDoc.data();


      if (
        user.uid !== currentUser.uid
      ) {

        users.push(user);

      }

    });


    /* FILTER GENDER */

    const filteredUsers =
      users.filter(user => {

        if (
          !myProfile.interestedIn ||
          myProfile.interestedIn.length === 0
        ) {

          return true;

        }


        return myProfile.interestedIn
          .includes(user.gender);

      });


    if (
      filteredUsers.length === 0
    ) {

      userList.innerHTML =
        "<p>Chưa tìm thấy người dùng phù hợp ❤️</p>";

      return;

    }


    userList.innerHTML = "";


    filteredUsers.forEach(user => {

      const card =
        createUserCard(user);

      userList.appendChild(card);

    });


  } catch (error) {

    console.error(error);

    userList.innerHTML =
      "<p>Có lỗi khi tải người dùng.</p>";

  }

}


/* =========================
   USER CARD
========================= */

function createUserCard(user) {

  const card =
    document.createElement("div");


  card.className =
    "user-card";


  const liked =
    user.likedBy &&
    user.likedBy.includes(
      currentUser.uid
    );


  const following =
    myProfile.following &&
    myProfile.following.includes(
      user.uid
    );


  card.innerHTML = `

    <img
      src="${user.avatarURL || ""}"
      class="user-avatar"
      alt="Avatar"
    >

    <div class="user-info">

      <h3>
        ${escapeHTML(user.displayName)}
      </h3>

      <p>
        @${escapeHTML(user.userId)}
      </p>

      <p>
        ${user.age || ""} tuổi
        •
        ${escapeHTML(user.hometown || "")}
      </p>

      <p>
        ${escapeHTML(user.gender || "")}
      </p>

    </div>


    <div class="card-buttons">

      <button
        class="like-btn"
        data-uid="${user.uid}"
      >
        ${liked ? "❤️ Đã thích" : "🤍 Thích"}
      </button>


      <button
        class="follow-btn"
        data-uid="${user.uid}"
      >
        ${following ? "✓ Đang theo dõi" : "+ Theo dõi"}
      </button>


      <button
        class="profile-btn"
        data-uid="${user.uid}"
      >
        👤 Hồ sơ
      </button>


      <button
        class="message-user-btn"
        data-uid="${user.uid}"
      >
        💬 Nhắn tin
      </button>

    </div>

  `;


  card
    .querySelector(".like-btn")
    .addEventListener(
      "click",
      () => toggleLike(user.uid)
    );


  card
    .querySelector(".follow-btn")
    .addEventListener(
      "click",
      () => toggleFollow(user.uid)
    );


  card
    .querySelector(".profile-btn")
    .addEventListener(
      "click",
      () => openProfile(user.uid)
    );


  card
    .querySelector(".message-user-btn")
    .addEventListener(
      "click",
      () => openChat(user)
    );


  return card;

}


/* =========================
   LIKE
========================= */

async function toggleLike(targetUid) {

  try {

    const targetRef =
      doc(db, "users", targetUid);


    const targetSnap =
      await getDoc(targetRef);


    if (!targetSnap.exists()) return;


    const target =
      targetSnap.data();


    const alreadyLiked =
      target.likedBy &&
      target.likedBy.includes(
        currentUser.uid
      );


    if (alreadyLiked) {

      await updateDoc(
        targetRef,
        {
          likedBy:
            arrayRemove(currentUser.uid)
        }
      );

    } else {

      await updateDoc(
        targetRef,
        {
          likedBy:
            arrayUnion(currentUser.uid)
        }
      );

    }


    loadHome();


  } catch (error) {

    console.error(error);

    alert("Không thể thích tài khoản");

  }

}


/* =========================
   FOLLOW
========================= */

async function toggleFollow(targetUid) {

  try {

    const targetRef =
      doc(db, "users", targetUid);


    const myRef =
      doc(db, "users", currentUser.uid);


    const isFollowing =
      myProfile.following &&
      myProfile.following.includes(
        targetUid
      );


    if (isFollowing) {

      await updateDoc(
        myRef,
        {
          following:
            arrayRemove(targetUid)
        }
      );


      await updateDoc(
        targetRef,
        {
          followers:
            arrayRemove(currentUser.uid)
        }
      );


      myProfile.following =
        myProfile.following.filter(
          uid => uid !== targetUid
        );


    } else {

      await updateDoc(
        myRef,
        {
          following:
            arrayUnion(targetUid)
        }
      );


      await updateDoc(
        targetRef,
        {
          followers:
            arrayUnion(currentUser.uid)
        }
      );


      if (!myProfile.following) {

        myProfile.following = [];

      }


      myProfile.following.push(targetUid);

    }


    loadHome();


  } catch (error) {

    console.error(error);

    alert("Không thể theo dõi");

  }

}


/* =========================
   PROFILE
========================= */

async function openProfile(uid) {

  try {

    const snapshot =
      await getDoc(
        doc(db, "users", uid)
      );


    if (!snapshot.exists()) {

      alert(
        "Không tìm thấy tài khoản"
      );

      return;

    }


    const user =
      snapshot.data();


    const profileContent =
      document.getElementById(
        "profileContent"
      );


    profileContent.innerHTML = `

      <div class="profile-big">

        <img
          src="${user.avatarURL || ""}"
          class="profile-avatar"
          alt="Avatar"
        >

        <h2>
          ${escapeHTML(user.displayName)}
        </h2>

        <p>
          @${escapeHTML(user.userId)}
        </p>

        <p>
          ${user.age || ""} tuổi
        </p>

        <p>
          📍 ${escapeHTML(user.hometown || "")}
        </p>

        <p>
          ${escapeHTML(user.gender || "")}
        </p>

        <p>
          👥 ${(user.followers || []).length}
          người theo dõi
        </p>


        <button id="profileFollowBtn">
          ${myProfile.following?.includes(user.uid)
            ? "✓ Đang theo dõi"
            : "+ Theo dõi"
          }
        </button>


        <button id="profileMessageBtn">
          💬 Nhắn tin
        </button>

      </div>

    `;


    document
      .getElementById("profileFollowBtn")
      .addEventListener(
        "click",
        async () => {

          await toggleFollow(user.uid);

          openProfile(user.uid);

        }
      );


    document
      .getElementById("profileMessageBtn")
      .addEventListener(
        "click",
        () => openChat(user)
      );


    showPage("profilePage");


  } catch (error) {

    console.error(error);

  }

}


document
  .getElementById("backFromProfileBtn")
  .addEventListener(
    "click",
    () => showPage("homePage")
  );


/* =========================
   SEARCH
========================= */

document
  .getElementById("searchBtn")
  .addEventListener(
    "click",
    searchUsers
  );


document
  .getElementById("globalSearchInput")
  .addEventListener(
    "keydown",
    event => {

      if (event.key === "Enter") {

        searchUsers();

      }

    }
  );


async function searchUsers() {

  const keyword =
    document
      .getElementById(
        "globalSearchInput"
      )
      .value
      .trim()
      .toLowerCase();


  if (!keyword) {

    loadHome();

    return;

  }


  const userList =
    document.getElementById("userList");


  try {

    const snapshot =
      await getDocs(
        collection(db, "users")
      );


    const results = [];


    snapshot.forEach(userDoc => {

      const user =
        userDoc.data();


      const name =
        (user.displayName || "")
        .toLowerCase();


      const id =
        (user.userId || "")
        .toLowerCase();


      if (
        user.uid !== currentUser.uid &&
        (
          name.includes(keyword) ||
          id.includes(keyword)
        )
      ) {

        results.push(user);

      }

    });


    userList.innerHTML = "";


    if (results.length === 0) {

      userList.innerHTML =
        "<p>Không tìm thấy người dùng.</p>";

      return;

    }


    results.forEach(user => {

      userList.appendChild(
        createUserCard(user)
      );

    });


    showPage("homePage");


  } catch (error) {

    console.error(error);

  }

}


/* =========================
   CHAT
========================= */

function createChatId(uid1, uid2) {

  return [uid1, uid2]
    .sort()
    .join("_");

}


async function openChat(user) {

  currentChatUser = user;


  document
    .getElementById("chatUserInfo")
    .innerHTML = `

      <strong>
        ${escapeHTML(user.displayName)}
      </strong>

      <small>
        @${escapeHTML(user.userId)}
      </small>

    `;


  showPage("chatPage");


  listenMessages();

}


function listenMessages() {

  if (unsubscribeMessages) {

    unsubscribeMessages();

  }


  const chatId =
    createChatId(
      currentUser.uid,
      currentChatUser.uid
    );


  const messagesRef =
    collection(
      db,
      "chats",
      chatId,
      "messages"
    );


  const q =
    query(
      messagesRef,
      orderBy("createdAt", "asc")
    );


  unsubscribeMessages =
    onSnapshot(
      q,
      snapshot => {

        const container =
          document.getElementById(
            "messagesContainer"
          );


        container.innerHTML = "";


        snapshot.forEach(messageDoc => {

          const message =
            messageDoc.data();


          const messageElement =
            document.createElement("div");


          const mine =
            message.senderUid ===
            currentUser.uid;


          messageElement.className =
            mine
              ? "message mine"
              : "message other";


          messageElement.innerHTML = `

            <div>
              ${escapeHTML(message.text)}
            </div>

          `;


          container.appendChild(
            messageElement
          );

        });


        container.scrollTop =
          container.scrollHeight;

      }
    );

}


document
  .getElementById("sendMessageBtn")
  .addEventListener(
    "click",
    sendMessage
  );


document
  .getElementById("messageInput")
  .addEventListener(
    "keydown",
    event => {

      if (event.key === "Enter") {

        sendMessage();

      }

    }
  );


async function sendMessage() {

  const input =
    document.getElementById(
      "messageInput"
    );


  const text =
    input.value.trim();


  if (
    !text ||
    !currentChatUser
  ) return;


  try {

    const chatId =
      createChatId(
        currentUser.uid,
        currentChatUser.uid
      );


    await setDoc(
      doc(db, "chats", chatId),
      {

        users: [
          currentUser.uid,
          currentChatUser.uid
        ],

        lastMessage: text,

        lastMessageTime:
          serverTimestamp(),

        lastSender:
          currentUser.uid

      },

      {
        merge: true
      }
    );


    await addDoc(
      collection(
        db,
        "chats",
        chatId,
        "messages"
      ),

      {

        senderUid:
          currentUser.uid,

        receiverUid:
          currentChatUser.uid,

        text,

        createdAt:
          serverTimestamp()

      }

    );


    input.value = "";


  } catch (error) {

    console.error(error);

    alert(
      "Không gửi được tin nhắn"
    );

  }

}


document
  .getElementById("backFromChatBtn")
  .addEventListener(
    "click",
    () => {

      if (unsubscribeMessages) {

        unsubscribeMessages();

        unsubscribeMessages = null;

      }


      showPage("messagesPage");

    }
  );


/* =========================
   CHAT LIST
========================= */

async function loadChatList() {

  const chatList =
    document.getElementById("chatList");


  chatList.innerHTML =
    "<p>Đang tải...</p>";


  try {

    const snapshot =
      await getDocs(
        collection(db, "chats")
      );


    chatList.innerHTML = "";


    const chats = [];


    snapshot.forEach(chatDoc => {

      const chat =
        chatDoc.data();


      if (
        chat.users &&
        chat.users.includes(
          currentUser.uid
        )
      ) {

        chats.push(chat);

      }

    });


    if (chats.length === 0) {

      chatList.innerHTML =
        "<p>Chưa có cuộc trò chuyện nào.</p>";

      return;

    }


    for (const chat of chats) {

      const otherUid =
        chat.users.find(
          uid => uid !== currentUser.uid
        );


      const userSnap =
        await getDoc(
          doc(db, "users", otherUid)
        );


      if (!userSnap.exists()) continue;


      const user =
        userSnap.data();


      const item =
        document.createElement("div");


      item.className =
        "chat-item";


      item.innerHTML = `

        <img
          src="${user.avatarURL || ""}"
          class="chat-avatar"
        >

        <div>

          <strong>
            ${escapeHTML(user.displayName)}
          </strong>

          <p>
            ${escapeHTML(
              chat.lastMessage || ""
            )}
          </p>

        </div>

      `;


      item.addEventListener(
        "click",
        () => openChat(user)
      );


      chatList.appendChild(item);

    }


  } catch (error) {

    console.error(error);

  }

}


/* =========================
   FOLLOWING
========================= */

document
  .querySelectorAll(".follow-tab")
  .forEach(button => {

    button.addEventListener(
      "click",
      () => {

        document
          .querySelectorAll(".follow-tab")
          .forEach(tab => {

            tab.classList.remove("active");

          });


        button.classList.add("active");


        if (
          button.dataset.tab ===
          "following"
        ) {

          loadFollowing();

        } else {

          loadFollowers();

        }

      }
    );

  });


async function loadFollowing() {

  await loadFollowUsers(
    myProfile.following || []
  );

}


async function loadFollowers() {

  await loadFollowUsers(
    myProfile.followers || []
  );

}


async function loadFollowUsers(uidList) {

  const followList =
    document.getElementById("followList");


  followList.innerHTML = "";


  if (uidList.length === 0) {

    followList.innerHTML =
      "<p>Chưa có dữ liệu.</p>";

    return;

  }


  for (const uid of uidList) {

    const snapshot =
      await getDoc(
        doc(db, "users", uid)
      );


    if (!snapshot.exists()) continue;


    const user =
      snapshot.data();


    followList.appendChild(
      createUserCard(user)
    );

  }

}


/* =========================
   MY PROFILE
========================= */

function loadMyProfile() {

  const box =
    document.getElementById(
      "myProfileBox"
    );


  box.innerHTML = `

    <div class="my-profile">

      <img
        src="${myProfile.avatarURL || ""}"
        class="profile-avatar-small"
      >

      <div>

        <h3>
          ${escapeHTML(myProfile.displayName)}
        </h3>

        <p>
          @${escapeHTML(myProfile.userId)}
        </p>

        <p>
          ${myProfile.age || ""} tuổi
        </p>

      </div>

    </div>

  `;

}


/* =========================
   EDIT PROFILE
========================= */

document
  .getElementById("editProfileBtn")
  .addEventListener(
    "click",
    () => {

      document
        .getElementById("displayNameInput")
        .value =
        myProfile.displayName || "";


      document
        .getElementById("userIdInput")
        .value =
        myProfile.userId || "";


      document
        .getElementById("birthdayInput")
        .value =
        myProfile.birthday || "";


      document
        .getElementById("hometownInput")
        .value =
        myProfile.hometown || "";


      document
        .getElementById("genderInput")
        .value =
        myProfile.gender || "";


      avatarPreview.src =
        myProfile.avatarURL || "";


      showScreen(setupScreen);

    }
  );


/* =========================
   NOTIFICATION
========================= */

document
  .getElementById("notificationBtn")
  .addEventListener(
    "click",
    async () => {

      if (!("Notification" in window)) {

        alert(
          "Thiết bị không hỗ trợ thông báo"
        );

        return;

      }


      const permission =
        await Notification.requestPermission();


      if (
        permission === "granted"
      ) {

        alert(
          "Đã bật thông báo 🔔"
        );

      } else {

        alert(
          "Bạn chưa cho phép thông báo"
        );

      }

    }
  );


/* =========================
   LOGOUT
========================= */

document
  .getElementById("logoutBtn")
  .addEventListener(
    "click",
    async () => {

      if (
        !confirm("Bạn có muốn đăng xuất?")
      ) return;


      try {

        await signOut(auth);

      } catch (error) {

        console.error(error);

      }

    }
  );


document
  .getElementById("changeAccountBtn")
  .addEventListener(
    "click",
    async () => {

      await signOut(auth);

    }
  );


/* =========================
   DELETE ACCOUNT
========================= */

document
  .getElementById("deleteAccountBtn")
  .addEventListener(
    "click",
    async () => {

      const confirmed =
        confirm(
          "Bạn có chắc chắn muốn xóa tài khoản? Hành động này không thể hoàn tác."
        );


      if (!confirmed) return;


      try {

        await deleteDoc(
          doc(
            db,
            "users",
            currentUser.uid
          )
        );


        await deleteUser(
          currentUser
        );


        alert(
          "Tài khoản đã được xóa"
        );


      } catch (error) {

        console.error(error);

        alert(
          "Không thể xóa tài khoản. Bạn có thể cần đăng nhập lại trước."
        );

      }

    }
  );


/* =========================
   ESCAPE HTML
========================= */

function escapeHTML(text) {

  if (
    text === undefined ||
    text === null
  ) return "";


  const div =
    document.createElement("div");


  div.textContent =
    String(text);


  return div.innerHTML;

}