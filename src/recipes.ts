// The menu. Familiar dishes remade with things from other worlds.
// `needs` are indices into INGREDIENTS; rarer ingredients make longer recipes.

export type Vessel = 'bowl' | 'plate' | 'cup' | 'bun' | 'skewer' | 'sundae';

export interface Recipe {
  id: string;
  name: string;
  blurb: string;
  needs: number[];
  vessel: Vessel;
  /** Already written in the book when the game starts. */
  starter?: boolean;
}

export const RECIPES: Recipe[] = [
  { id: 'pho-tao', name: 'Phở Tảo Đèn', blurb: 'Nước trong, sợi tảo sáng dần khi nóng.', needs: [0, 1], vessel: 'bowl', starter: true },
  { id: 'com-chay', name: 'Cơm Cháy Muối Sao', blurb: 'Giòn rụm, rắc muối tinh thể lạo xạo.', needs: [1, 2], vessel: 'plate', starter: true },
  { id: 'goi-rong', name: 'Gỏi Rong Sắt', blurb: 'Dai, mặn gắt, thợ mỏ rất chuộng.', needs: [2, 3], vessel: 'plate', starter: true },
  { id: 'che-bot', name: 'Chè Bọt Biển', blurb: 'Bọt nổ lách tách trên đầu lưỡi.', needs: [4, 0], vessel: 'cup' },

  { id: 'keo-may', name: 'Kẹo Bông Đá', blurb: 'Nhẹ tới mức phải giữ que cho khỏi bay.', needs: [5, 6], vessel: 'skewer' },
  { id: 'soda-gio', name: 'Soda Quả Gió', blurb: 'Uống xong ợ ra một cơn gió nhỏ.', needs: [6, 0], vessel: 'cup' },
  { id: 'xoi-reu', name: 'Xôi Rêu Ấm', blurb: 'Dẻo, thơm, ăn xong chỉ muốn ngả lưng.', needs: [7, 1], vessel: 'plate' },
  { id: 'banh-bao', name: 'Bánh Bao Mây', blurb: 'Vỏ xốp như mây, nhân ngọt ấm.', needs: [5, 7, 4], vessel: 'bun' },

  { id: 'chao-dem', name: 'Cháo Đêm Trắng', blurb: 'Món của người mất ngủ.', needs: [8, 7, 9], vessel: 'bowl' },
  { id: 'tra-sua', name: 'Trà Sữa Hoa Đêm', blurb: 'Trân châu là nấm đèn, lắc lên thì sáng.', needs: [8, 9, 4], vessel: 'cup' },
  { id: 'banh-mi', name: 'Bánh Mì Nhựa Đen', blurb: 'Vỏ đen bóng, ruột nóng hổi.', needs: [10, 3, 1], vessel: 'bun' },

  { id: 'lau-nham', name: 'Lẩu Nham Thạch', blurb: 'Sôi mãi không cần lửa.', needs: [11, 2, 3], vessel: 'bowl' },
  { id: 'nem-tro', name: 'Nem Nướng Tro', blurb: 'Chua cay, ám khói núi lửa.', needs: [13, 11, 1], vessel: 'skewer' },
  { id: 'kem-pha-le', name: 'Kem Pha Lê Lạnh', blurb: 'Lạnh buốt giữa mùa phun trào.', needs: [12, 4, 0], vessel: 'sundae' },

  { id: 'sup-ngoc', name: 'Súp Ngọc Vực', blurb: 'Một viên ngọc tan chậm trong đáy bát.', needs: [14, 0, 9, 8], vessel: 'bowl' },
  { id: 'banh-xeo', name: 'Bánh Xèo Lông Mây', blurb: 'Vàng giòn, phải úp đĩa lên kẻo bay mất.', needs: [15, 6, 5, 1], vessel: 'plate' },
  { id: 'che-tim', name: 'Chè Tim Cổ', blurb: 'Công thức người trông trạm cũ giấu kỹ nhất.', needs: [16, 8, 7, 12], vessel: 'sundae' },
  { id: 'pho-loi', name: 'Phở Lõi Dung Nham', blurb: 'Tô phở nóng nhất hệ sao.', needs: [17, 11, 3, 13], vessel: 'bowl' },
];

export const recipeById = (id: string | null) => RECIPES.find((r) => r.id === id);
