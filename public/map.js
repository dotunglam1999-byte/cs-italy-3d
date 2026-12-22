(function (exports) {
  // Kích thước: x (-55..55), z (-60..60), y (độ cao)
  // type quyết định màu/vật liệu khi dựng 3D
  const BOXES = [
    // --- SÀN ĐẤT CHÍNH (y = 0) ---
    { x: 0, y: -0.5, z: 0, w: 112, h: 1, d: 122, type: 'cobble' },

    // --- TƯỜNG BAO QUANH BẢN ĐỒ ---
    { x: 0, y: 5, z: -60.5, w: 112, h: 12, d: 2, type: 'wall_cream' },
    { x: 0, y: 5, z: 60.5, w: 112, h: 12, d: 2, type: 'wall_cream' },
    { x: -55.5, y: 5, z: 0, w: 2, h: 12, d: 122, type: 'wall_cream' },
    { x: 55.5, y: 5, z: 0, w: 2, h: 12, d: 122, type: 'wall_cream' },

    // --- NỀN QUẢNG TRƯỜNG TRÊN & CT SPAWN (Độ cao y = 1.5) ---
    { x: 0, y: 0.75, z: -26, w: 110, h: 1.5, d: 68, type: 'stone_floor' },

    // Bậc thang đường Mid (từ z=22 lên quảng trường z=8)
    { x: 0, y: 0.25, z: 20, w: 20, h: 0.5, d: 4, type: 'stone_step' },
    { x: 0, y: 0.5, z: 16, w: 20, h: 1.0, d: 4, type: 'stone_step' },
    { x: 0, y: 0.75, z: 11, w: 20, h: 1.5, d: 6, type: 'stone_step' },

    // Bậc thang khu Chợ Market (bên phải x=26..54)
    { x: 40, y: 0.25, z: 18, w: 28, h: 0.5, d: 4, type: 'stone_step' },
    { x: 40, y: 0.5, z: 14, w: 28, h: 1.0, d: 4, type: 'stone_step' },
    { x: 40, y: 0.75, z: 10, w: 28, h: 1.5, d: 4, type: 'stone_step' },

    // Bậc thang khu Apartments (bên trái x=-54..-26)
    { x: -40, y: 0.25, z: 18, w: 28, h: 0.5, d: 4, type: 'stone_step' },
    { x: -40, y: 0.5, z: 14, w: 28, h: 1.0, d: 4, type: 'stone_step' },
    { x: -40, y: 0.75, z: 10, w: 28, h: 1.5, d: 4, type: 'stone_step' },

    // --- CÁC TÒA NHÀ CHIA LÀN (ĐẶC TRƯNG ITALY) ---
    // Khối nhà trái (ngăn Mid và Apartments) - có lối thông ở z=26..34
    { x: -18, y: 4.5, z: 38, w: 16, h: 9, d: 8, type: 'wall_ochre' },
    { x: -18, y: 4.5, z: 14, w: 16, h: 9, d: 24, type: 'wall_ochre' },
    { x: -18, y: 4.5, z: -8, w: 16, h: 9, d: 10, type: 'wall_cream' },

    // Khối nhà phải (ngăn Mid và Market) - có lối thông ở z=22..30
    { x: 18, y: 4.5, z: 38, w: 14, h: 9, d: 10, type: 'wall_cream' },
    { x: 18, y: 4.5, z: 8, w: 14, h: 9, d: 26, type: 'wall_ochre' },

    // Khối nhà giữa quảng trường (chắn tầm nhìn thẳng từ T-Mid sang CT-Spawn)
    { x: -14, y: 5, z: -38, w: 16, h: 8, d: 12, type: 'wall_ochre' },
    { x: 16, y: 5, z: -38, w: 14, h: 8, d: 12, type: 'wall_cream' },

    // --- BAN CÔNG APARTMENTS TRÊN CAO (y = 3.5, ngắm xuống Mid/Quảng trường) ---
    { x: -38, y: 1.75, z: -12, w: 18, h: 3.5, d: 22, type: 'stone_floor' },
    // Cầu thang lên ban công từ phía T-Apartments (z=5 -> z=-1)
    { x: -38, y: 1.0, z: 5, w: 10, h: 2.0, d: 4, type: 'stone_step' },
    { x: -38, y: 1.25, z: 2, w: 10, h: 2.5, d: 3, type: 'stone_step' },
    { x: -38, y: 1.5, z: -0.5, w: 10, h: 3.0, d: 2, type: 'stone_step' },
    // Cầu thang xuống từ ban công ra CT-Trái (z=-23 -> z=-29)
    { x: -38, y: 1.5, z: -24.5, w: 10, h: 3.0, d: 3, type: 'stone_step' },
    { x: -38, y: 1.25, z: -27, w: 10, h: 2.5, d: 3, type: 'stone_step' },
    { x: -38, y: 1.0, z: -29.5, w: 10, h: 2.0, d: 3, type: 'stone_step' },
    // Lan can thấp trên ban công để núp bắn
    { x: -29.5, y: 4.1, z: -12, w: 1, h: 1.2, d: 22, type: 'terracotta' },

    // --- ĐÀI PHUN NƯỚC ĐẶC TRƯNG Ở QUẢNG TRƯỜNG (x=0, z=-18, nền y=1.5) ---
    { x: 0, y: 2.0, z: -18, w: 7, h: 1.0, d: 7, type: 'stone_step' },
    { x: 0, y: 2.55, z: -18, w: 5.5, h: 0.2, d: 5.5, type: 'water' },
    { x: 0, y: 3.2, z: -18, w: 1.6, h: 2.4, d: 1.6, type: 'stone_floor' },

    // --- CỔNG VÒM TRANG TRÍ TRÊN ĐƯỜNG MID & T-SPAWN ---
    { x: -9, y: 3.5, z: 36, w: 2, h: 7, d: 2, type: 'terracotta' },
    { x: 9, y: 3.5, z: 36, w: 2, h: 7, d: 2, type: 'terracotta' },
    { x: 0, y: 6.5, z: 36, w: 20, h: 2, d: 2, type: 'wall_cream' },

    { x: -9, y: 4.5, z: 2, w: 2, h: 6, d: 2, type: 'terracotta' },
    { x: 9, y: 4.5, z: 2, w: 2, h: 6, d: 2, type: 'terracotta' },
    { x: 0, y: 7.5, z: 2, w: 20, h: 2, d: 2, type: 'wall_ochre' },

    // --- THÙNG GỖ & QUẦY CHỢ HOA QUẢ (CHỖ NẤP BẮN NHAU) ---
    // Khu vực Mid
    { x: -4, y: 0.9, z: 28, w: 2.4, h: 1.8, d: 2.4, type: 'crate' },
    { x: 5, y: 0.7, z: 24, w: 2, h: 1.4, d: 2, type: 'crate' },
    { x: -6, y: 2.4, z: -4, w: 2.4, h: 1.8, d: 2.4, type: 'crate' },
    { x: 7, y: 2.2, z: -7, w: 2, h: 1.4, d: 2, type: 'crate' },

    // Khu vực Chợ (Market - bên phải)
    { x: 34, y: 1.0, z: 34, w: 3, h: 2.0, d: 3, type: 'crate' },
    { x: 44, y: 0.7, z: 28, w: 3, h: 1.4, d: 4, type: 'fruit_red' },
    { x: 32, y: 0.7, z: 22, w: 2.5, h: 1.4, d: 3.5, type: 'fruit_green' },
    { x: 46, y: 2.4, z: -12, w: 3, h: 1.8, d: 3, type: 'crate' },
    { x: 35, y: 2.2, z: -22, w: 2.5, h: 1.4, d: 2.5, type: 'fruit_red' },

    // Khu vực T-Spawn (Nam)
    { x: -12, y: 0.9, z: 48, w: 2.5, h: 1.8, d: 2.5, type: 'crate' },
    { x: 14, y: 0.9, z: 50, w: 3, h: 1.8, d: 2.5, type: 'crate' },

    // Khu vực CT-Spawn (Bắc)
    { x: 0, y: 2.4, z: -45, w: 3.5, h: 1.8, d: 2.5, type: 'crate' },
    { x: -24, y: 2.4, z: -46, w: 2.5, h: 1.8, d: 2.5, type: 'crate' },
    { x: 28, y: 2.4, z: -44, w: 2.5, h: 1.8, d: 2.5, type: 'crate' }
  ];

  // 4 vị trí hồi sinh cho mỗi đội (4vs4 không bị kẹt vào nhau)
  const SPAWNS = {
    T: [
      { x: -6, y: 0.1, z: 53, yaw: 0 },
      { x: 0, y: 0.1, z: 55, yaw: 0 },
      { x: 6, y: 0.1, z: 53, yaw: 0 },
      { x: 24, y: 0.1, z: 52, yaw: 0 }
    ],
    CT: [
      { x: -6, y: 1.6, z: -53, yaw: Math.PI },
      { x: 0, y: 1.6, z: -55, yaw: Math.PI },
      { x: 6, y: 1.6, z: -53, yaw: Math.PI },
      { x: 22, y: 1.6, z: -52, yaw: Math.PI }
    ]
  };

  exports.ITALY_MAP = { BOXES, SPAWNS };
})(typeof module !== 'undefined' && module.exports ? module.exports : window);
