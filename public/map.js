(function (exports) {
  const BOXES = [
    // --- SÀN ĐẤT CHÍNH (y = 0) ---
    { x: 0, y: -0.5, z: 0, w: 112, h: 1, d: 122, type: 'cobble' },

    // --- TƯỜNG BAO QUANH BẢN ĐỒ ---
    { x: 0, y: 6.5, z: -60.5, w: 112, h: 15, d: 2, type: 'wall_window' },
    { x: 0, y: 6.5, z: 60.5, w: 112, h: 15, d: 2, type: 'wall_window' },
    { x: -55.5, y: 6.5, z: 0, w: 2, h: 15, d: 122, type: 'wall_window' },
    { x: 55.5, y: 6.5, z: 0, w: 2, h: 15, d: 122, type: 'wall_window' },

    // --- NỀN QUẢNG TRƯỜNG TRÊN & CT SPAWN (y = 1.5) ---
    { x: 0, y: 0.75, z: -26, w: 110, h: 1.5, d: 68, type: 'stone_floor' },

    // Bậc thang đường Mid
    { x: 0, y: 0.25, z: 20, w: 20, h: 0.5, d: 4, type: 'stone_step' },
    { x: 0, y: 0.5, z: 16, w: 20, h: 1.0, d: 4, type: 'stone_step' },
    { x: 0, y: 0.75, z: 11, w: 20, h: 1.5, d: 6, type: 'stone_step' },

    // Bậc thang khu Chợ Market (bên phải)
    { x: 40, y: 0.25, z: 18, w: 28, h: 0.5, d: 4, type: 'stone_step' },
    { x: 40, y: 0.5, z: 14, w: 28, h: 1.0, d: 4, type: 'stone_step' },
    { x: 40, y: 0.75, z: 10, w: 28, h: 1.5, d: 4, type: 'stone_step' },

    // Bậc thang khu Apartments (bên trái)
    { x: -40, y: 0.25, z: 18, w: 28, h: 0.5, d: 4, type: 'stone_step' },
    { x: -40, y: 0.5, z: 14, w: 28, h: 1.0, d: 4, type: 'stone_step' },
    { x: -40, y: 0.75, z: 10, w: 28, h: 1.5, d: 4, type: 'stone_step' },

    // --- TÒA NHÀ ĐẶC TRƯNG ITALY ---
    { x: -18, y: 5, z: 38, w: 16, h: 10, d: 8, type: 'wall_ochre' },
    { x: -18, y: 10.4, z: 38, w: 17, h: 0.8, d: 9, type: 'roof_tile' },

    { x: -18, y: 5, z: 14, w: 16, h: 10, d: 24, type: 'wall_window' },
    { x: -18, y: 10.4, z: 14, w: 17, h: 0.8, d: 25, type: 'roof_tile' },

    { x: -18, y: 5, z: -8, w: 16, h: 10, d: 10, type: 'wall_cream' },
    { x: -18, y: 10.4, z: -8, w: 17, h: 0.8, d: 11, type: 'roof_tile' },

    { x: 18, y: 5, z: 38, w: 14, h: 10, d: 10, type: 'wall_window' },
    { x: 18, y: 10.4, z: 38, w: 15, h: 0.8, d: 11, type: 'roof_tile' },

    { x: 18, y: 5, z: 8, w: 14, h: 10, d: 26, type: 'wall_ochre' },
    { x: 18, y: 10.4, z: 8, w: 15, h: 0.8, d: 27, type: 'roof_tile' },

    { x: -14, y: 5.5, z: -38, w: 16, h: 9, d: 12, type: 'wall_window' },
    { x: -14, y: 10.4, z: -38, w: 17, h: 0.8, d: 13, type: 'roof_tile' },

    { x: 16, y: 5.5, z: -38, w: 14, h: 9, d: 12, type: 'wall_ochre' },
    { x: 16, y: 10.4, z: -38, w: 15, h: 0.8, d: 13, type: 'roof_tile' },

    // --- BAN CÔNG APARTMENTS TRÊN CAO (y = 3.5) ---
    { x: -38, y: 1.75, z: -12, w: 18, h: 3.5, d: 22, type: 'stone_floor' },
    { x: -38, y: 1.0, z: 5, w: 10, h: 2.0, d: 4, type: 'stone_step' },
    { x: -38, y: 1.25, z: 2, w: 10, h: 2.5, d: 3, type: 'stone_step' },
    { x: -38, y: 1.5, z: -0.5, w: 10, h: 3.0, d: 2, type: 'stone_step' },
    { x: -38, y: 1.5, z: -24.5, w: 10, h: 3.0, d: 3, type: 'stone_step' },
    { x: -38, y: 1.25, z: -27, w: 10, h: 2.5, d: 3, type: 'stone_step' },
    { x: -38, y: 1.0, z: -29.5, w: 10, h: 2.0, d: 3, type: 'stone_step' },
    { x: -29.5, y: 4.1, z: -12, w: 1, h: 1.2, d: 22, type: 'terracotta' },
    { x: -42, y: 7.5, z: -12, w: 10, h: 0.5, d: 20, type: 'roof_tile' },

    // --- ĐÀI PHUN NƯỚC QUẢNG TRƯỜNG (x=0, z=-18) ---
    { x: 0, y: 2.0, z: -18, w: 8, h: 1.0, d: 8, type: 'stone_step' },
    { x: 0, y: 2.55, z: -18, w: 6.4, h: 0.2, d: 6.4, type: 'water' },
    { x: 0, y: 3.5, z: -18, w: 1.8, h: 2.8, d: 1.8, type: 'stone_floor' },
    { x: 0, y: 4.9, z: -18, w: 3.0, h: 0.4, d: 3.0, type: 'stone_step' },

    // --- CỔNG VÒM ITALY & ĐÈN ĐƯỜNG ---
    { x: -9, y: 3.5, z: 36, w: 2, h: 7, d: 2, type: 'terracotta' },
    { x: 9, y: 3.5, z: 36, w: 2, h: 7, d: 2, type: 'terracotta' },
    { x: 0, y: 6.8, z: 36, w: 20, h: 2.4, d: 2, type: 'wall_cream' },

    { x: -9, y: 4.5, z: 2, w: 2, h: 6, d: 2, type: 'terracotta' },
    { x: 9, y: 4.5, z: 2, w: 2, h: 6, d: 2, type: 'terracotta' },
    { x: 0, y: 7.8, z: 2, w: 20, h: 2.4, d: 2, type: 'wall_ochre' },

    // Mái che sọc đỏ-trắng ở Chợ Market
    { x: 46, y: 4.5, z: 28, w: 6, h: 0.4, d: 8, type: 'awning' },
    { x: 32, y: 4.5, z: 22, w: 6, h: 0.4, d: 7, type: 'awning' },
    { x: 46, y: 5.8, z: -12, w: 6, h: 0.4, d: 8, type: 'awning' },

    // Đèn đường phát sáng ấm
    { x: -9.5, y: 4.6, z: 26, w: 0.6, h: 0.8, d: 0.6, type: 'lantern' },
    { x: 10.5, y: 4.6, z: 26, w: 0.6, h: 0.8, d: 0.6, type: 'lantern' },
    { x: -27, y: 5.0, z: -2, w: 0.6, h: 0.8, d: 0.6, type: 'lantern' },
    { x: 26, y: 5.0, z: -16, w: 0.6, h: 0.8, d: 0.6, type: 'lantern' },

    // Cây Bách Địa Trung Hải (Cypress) trang trí quảng trường & Spawn
    { x: -21, y: 2.2, z: -26, w: 2.2, h: 1.4, d: 2.2, type: 'terracotta' },
    { x: -21, y: 6.2, z: -26, w: 2.4, h: 7.0, d: 2.4, type: 'cypress' },
    { x: 21, y: 2.2, z: -26, w: 2.2, h: 1.4, d: 2.2, type: 'terracotta' },
    { x: 21, y: 6.2, z: -26, w: 2.4, h: 7.0, d: 2.4, type: 'cypress' },
    { x: -20, y: 0.7, z: 54, w: 2.2, h: 1.4, d: 2.2, type: 'terracotta' },
    { x: -20, y: 4.7, z: 54, w: 2.4, h: 7.0, d: 2.4, type: 'cypress' },

    // --- THÙNG GỖ, THÙNG RƯỢU & QUẦY HOA QUẢ ---
    { x: -4, y: 0.9, z: 28, w: 2.4, h: 1.8, d: 2.4, type: 'crate' },
    { x: 5, y: 0.7, z: 24, w: 2.0, h: 1.4, d: 2.0, type: 'barrel' },
    { x: -6, y: 2.4, z: -4, w: 2.4, h: 1.8, d: 2.4, type: 'crate' },
    { x: 7, y: 2.2, z: -7, w: 2.0, h: 1.4, d: 2.0, type: 'barrel' },

    { x: 34, y: 1.0, z: 34, w: 3, h: 2.0, d: 3, type: 'crate' },
    { x: 45, y: 0.7, z: 28, w: 3, h: 1.4, d: 4.5, type: 'fruit_red' },
    { x: 32, y: 0.7, z: 22, w: 2.6, h: 1.4, d: 3.5, type: 'fruit_green' },
    { x: 46, y: 2.4, z: -12, w: 3, h: 1.8, d: 3, type: 'crate' },
    { x: 35, y: 2.2, z: -22, w: 2.5, h: 1.4, d: 2.5, type: 'fruit_red' },

    { x: -12, y: 0.9, z: 48, w: 2.5, h: 1.8, d: 2.5, type: 'crate' },
    { x: 14, y: 0.9, z: 50, w: 2.8, h: 1.8, d: 2.4, type: 'barrel' },
    { x: 17, y: 0.9, z: 50, w: 2.2, h: 1.4, d: 2.2, type: 'barrel' },

    { x: 0, y: 2.4, z: -45, w: 3.5, h: 1.8, d: 2.5, type: 'crate' },
    { x: -24, y: 2.4, z: -46, w: 2.5, h: 1.8, d: 2.5, type: 'barrel' },
    { x: 28, y: 2.4, z: -44, w: 2.5, h: 1.8, d: 2.5, type: 'crate' }
  ];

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
