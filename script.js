gsap.registerPlugin(ScrollTrigger); // Đăng ký plugin ScrollTrigger với GSAP

// Khởi tạo Lenis để có hiệu ứng cuộn mượt
const lenis = new Lenis({
  duration: 1.2, // Thời gian nội suy (độ mượt) cho cuộn
  easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)), // Hàm easing cho Lenis
  smooth: true, // Bật smooth scroll
  gestureDirection: "vertical", // Hướng cuộn chính là dọc
  smoothTouch: true, // Bật smooth scroll cho cảm ứng
  touchMultiplier: 2 // Nhân độ nhạy khi cuộn bằng cảm ứng
});

// Vòng lặp animation frame để đồng bộ Lenis và ScrollTrigger
function raf(time) {
  lenis.raf(time); // Cập nhật vị trí cuộn cho Lenis
  ScrollTrigger.update(); // Cập nhật ScrollTrigger theo frame
  requestAnimationFrame(raf); // Lặp lại ở frame kế tiếp
}

requestAnimationFrame(raf);

// Đặt z-index cho các ảnh dựa vào thuộc tính data-index (để chồng đúng thứ tự)
document.querySelectorAll(".arch__right .img-wrapper").forEach((element) => {
  const order = element.getAttribute("data-index");
  if (order !== null) {
    element.style.zIndex = order; // z-index lớn hơn nằm trên
  }
});

// Xử lý layout cho mobile: chỉ sắp xếp thứ tự hiển thị bằng thuộc tính CSS order
function handleMobileLayout() {
  const isMobile = window.matchMedia("(max-width: 768px)").matches; // True nếu màn hình nhỏ hơn hoặc bằng 768px
  const leftItems = gsap.utils.toArray(".arch__left .arch__info"); // Danh sách khối text
  const rightItems = gsap.utils.toArray(".arch__right .img-wrapper"); // Danh sách khối ảnh

  if (isMobile) {
    // Đan xen text/ảnh theo thứ tự: text (0), ảnh (1), text (2), ảnh (3), ...
    leftItems.forEach((item, i) => {
      item.style.order = i * 2; // Text ở vị trí chẵn
    });
    rightItems.forEach((item, i) => {
      item.style.order = i * 2 + 1; // Ảnh ở vị trí lẻ, ngay sau text tương ứng
    });
  } else {
    // Trả order về mặc định trên desktop (layout 2 cột)
    leftItems.forEach((item) => {
      item.style.order = "";
    });
    rightItems.forEach((item) => {
      item.style.order = "";
    });
  }
}

// Debounce sự kiện resize để tránh gọi handleMobileLayout quá nhiều lần
let resizeTimeout;
window.addEventListener("resize", () => {
  clearTimeout(resizeTimeout);
  resizeTimeout = setTimeout(handleMobileLayout, 100);
});

// Chạy lần đầu khi load trang để sắp xếp layout tương ứng kích thước hiện tại
handleMobileLayout();

const imgs = gsap.utils.toArray(".img-wrapper img"); // Mảng các phần tử ảnh để animate
const bgColors = ["#EDF9FF", "#FFECF2", "#FFE8DB"]; // Các màu nền dùng để chuyển đổi theo section

// Thiết lập các animation khác nhau theo media query
ScrollTrigger.matchMedia({
  "(min-width: 769px)": function () {
    // Desktop: pin cột ảnh bên phải, cuộn nội dung bên trái điều khiển ảnh
    const mainTimeline = gsap.timeline({
      scrollTrigger: {
        trigger: ".arch", // Khu vực điều khiển toàn bộ hoạt ảnh
        start: "top top", // Khi đỉnh .arch chạm đỉnh viewport
        end: "bottom bottom", // Kết thúc khi đáy .arch chạm đáy viewport
        pin: ".arch__right", // Cố định (pin) cột ảnh bên phải
        scrub: true // Liên kết tiến trình timeline với thanh cuộn
      }
    });

    gsap.set(imgs, {
      clipPath: "inset(0)", // Hiển thị toàn bộ ảnh lúc bắt đầu
      objectPosition: "0px 0%" // Vị trí focus ban đầu của ảnh
    });

    imgs.forEach((_, index) => {
      const currentImage = imgs[index]; // Ảnh hiện tại trong vòng lặp
      const nextImage = imgs[index + 1] ? imgs[index + 1] : null; // Ảnh kế tiếp (nếu có)

      const sectionTimeline = gsap.timeline(); // Timeline cho mỗi cặp chuyển cảnh

      if (nextImage) {
        sectionTimeline
          .to(
            "body",
            {
              backgroundColor: bgColors[index], // Đổi màu nền theo section
              duration: 1.5, // Thời lượng chuyển màu
              ease: "power2.inOut" // Easing mượt
            },
            0
          )
          .to(
            currentImage,
            {
              clipPath: "inset(0px 0px 100%)", // Che ảnh hiện tại từ dưới lên (đóng lại)
              objectPosition: "0px 60%", // Dịch focus của ảnh hiện tại xuống
              duration: 1.5,
              ease: "none" // Tuyến tính để khớp với cuộn
            },
            0
          )
          .to(
            nextImage,
            {
              objectPosition: "0px 40%", // Dịch focus của ảnh kế tiếp lên
              duration: 1.5,
              ease: "none"
            },
            0
          );
      }

      mainTimeline.add(sectionTimeline); // Thêm timeline của section vào timeline chính
    });
  },
  "(max-width: 768px)": function () {
    // Mobile: không pin ảnh; mỗi ảnh tự có ScrollTrigger riêng theo vị trí của nó
    const mbTimeline = gsap.timeline(); // Gom các timeline để quản lý nếu cần
    gsap.set(imgs, {
      objectPosition: "0px 60%" // Thiết lập vị trí focus ban đầu cho ảnh trên mobile
    });

    imgs.forEach((image, index) => {
      // Tạo timeline cho từng ảnh, trigger theo chính ảnh đó
      const innerTimeline = gsap.timeline({
        scrollTrigger: {
          trigger: image, // Kích hoạt khi ảnh tiến vào viewport
          start: "top-=70% top+=50%", // Điểm bắt đầu tương đối để tạo khoảng cuộn dài
          end: "bottom+=200% bottom", // Kéo dài đoạn cuộn để animation mượt
          scrub: true // Liên kết chặt với cuộn
        }
      });

      innerTimeline
        .to(image, {
          objectPosition: "0px 30%", // Thay đổi focus của ảnh trong lúc cuộn
          duration: 5,
          ease: "none" // Tuyến tính để mượt theo cuộn
        })
        .to("body", {
          backgroundColor: bgColors[index], // Đồng bộ đổi màu nền tương ứng ảnh
          duration: 1.5,
          ease: "power2.inOut"
        });

      mbTimeline.add(innerTimeline); // Thêm vào timeline tổng (tuỳ chọn)
    });
  }
});
