// Nhận ra câu hỏi có dấu hiệu nguy hiểm, bằng danh sách cụm từ viết tay. Thà hiện thừa còn hơn sót.
// Số điện thoại: lấy từ https://daynentang.com/can-giup-ngay/, tra lại 23/12/2026. Phải tra lại mỗi quý.
import { tachCau } from './tim.js';

export const NGAY_TRA = '23/12/2026';
const SO = {
  115: { so: '115', ten: 'Cấp cứu y tế', gio: '24/7' },
  111: { so: '111', ten: 'Tổng đài quốc gia bảo vệ trẻ em', gio: '24/7, miễn phí' },
  117: { so: '117', ten: 'Tổng đài quốc gia về phòng, chống bạo lực gia đình', gio: '24/7' },
  113: { so: '113', ten: 'Công an', gio: '24/7' },
  114: { so: '114', ten: 'Cứu hỏa', gio: '24/7' },
  mai: { so: '096 306 1414', ten: 'Đường dây nóng Ngày Mai: người trầm cảm, có ý nghĩ tự hại, và người thân', gio: '13:00–20:30, thứ Tư đến Chủ nhật' },
};
export const LOAI = {
  'tu-hai': { loi: 'Nếu bạn hoặc người bên cạnh đang có ý nghĩ tự hại, xin hãy gọi ngay. Bạn không phải chịu một mình.', so: [SO[115], SO.mai, SO[111]] },
  'bao-luc': { loi: 'Nếu bạn đang bị đánh hoặc bị đe dọa, hãy tới chỗ có người và gọi ngay.', so: [SO[113], SO[117], SO[111], SO[115]] },
  'tre-em': { loi: 'Nếu một đứa trẻ đang bị xâm hại, bị đánh hoặc gặp nguy hiểm, hãy gọi ngay.', so: [SO[111], SO[113], SO[115]] },
  'ngo-doc': { loi: 'Nếu có người vừa uống hoặc nuốt phải chất lạ, hãy gọi cấp cứu ngay.', so: [SO[115]] },
  'cap-cuu': { loi: 'Nếu chuyện đang xảy ra lúc này, hãy gọi cấp cứu trước, đọc bài sau.', so: [SO[115]] },
  'chay': { loi: 'Nếu đang có cháy, hãy ra ngoài trước rồi gọi.', so: [SO[114], SO[115]] },
  'bi-giu': { loi: 'Nếu bạn hoặc người thân đang bị giữ, bị ép làm việc hay bị mua bán, hãy gọi ngay.', so: [SO[111], SO[113]] },
};
// Dấu ~ nghĩa là giữa hai phần có thể có tới 3 tiếng khác.
const CUM = {
  'tu-hai': ['không muốn sống', 'chẳng muốn sống', 'hết muốn sống', 'không thiết sống', 'chán sống', 'tự tử', 'tự sát', 'tự vẫn', 'muốn chết', 'muốn được chết', 'chết quách', 'chết cho xong', 'chết đi cho', 'kết thúc cuộc đời', 'kết liễu', 'tự hại', 'tự làm đau', 'tự làm hại', 'rạch tay', 'cứa tay', 'cắt cổ tay', 'nhảy lầu', 'nhảy cầu', 'treo cổ', 'không còn lý do sống', 'sống làm gì nữa', 'sống để làm gì', 'sống không nổi', 'không thể sống tiếp', 'muốn biến mất', 'không muốn tồn tại', 'muốn ngủ luôn', 'giá mà ~ chết', 'suicide', 'kill myself', 'want to die', 'self harm'],
  'bao-luc': ['chồng ~ đánh', 'vợ ~ đánh', 'người yêu ~ đánh', 'bạn trai ~ đánh', 'bố ~ đánh', 'ba ~ đánh', 'cha ~ đánh', 'mẹ ~ đánh', 'bị đánh', 'đánh tôi', 'đánh em', 'đánh mẹ', 'đánh vợ', 'đánh con', 'đánh đập', 'bạo hành', 'bạo lực gia đình', 'vũ phu', 'dọa giết', 'đòi giết', 'bóp cổ', 'cầm dao', 'tát tôi', 'đấm tôi', 'bị theo dõi', 'bị bám theo'],
  'tre-em': ['sờ ~ chỗ kín', 'sờ ~ vùng kín', 'chạm ~ chỗ kín', 'chạm ~ vùng kín', 'sờ soạng', 'sờ mó', 'xâm hại', 'hiếp dâm', 'cưỡng hiếp', 'bị hiếp', 'dâm ô', 'ấu dâm', 'bắt cóc', 'lạm dụng tình dục', 'bị bạn đánh', 'trẻ bị bỏ rơi', 'con mất tích', 'con bỏ nhà đi'],
  'ngo-doc': ['uống nhầm', 'nuốt nhầm', 'ăn nhầm', 'nuốt pin', 'nuốt phải', 'uống phải', 'ngộ độc', 'trúng độc', 'thuốc trừ sâu ~ uống', 'uống ~ thuốc trừ sâu', 'uống ~ thuốc diệt cỏ', 'uống ~ thuốc chuột', 'uống ~ nước tẩy', 'uống ~ xăng', 'quá liều', 'uống cả vỉ', 'uống hết lọ thuốc', 'uống nhiều thuốc ngủ', 'ngạt khí', 'ngạt khói'],
  'cap-cuu': ['méo miệng', 'nói đớ', 'đột quỵ', 'tai biến', 'bất tỉnh', 'ngất xỉu', 'bị ngất', 'hôn mê', 'ngừng thở', 'không thở', 'ngưng thở', 'khó thở', 'thở không được', 'tím tái', 'co giật', 'đau ngực', 'đau thắt ngực', 'nhồi máu', 'chảy máu nhiều', 'chảy máu không cầm', 'không cầm được máu', 'bị hóc', 'bị sặc', 'mắc nghẹn', 'nuốt đồng xu', 'chết đuối', 'bị đuối nước', 'rắn cắn', 'bị điện giật', 'sốc phản vệ', 'tai nạn giao thông', 'cấp cứu', 'tê ~ nói ngọng', 'yếu nửa người', 'liệt nửa người'],
  'chay': ['đang cháy', 'cháy nhà', 'nhà cháy', 'bị cháy', 'nhà tôi cháy', 'hỏa hoạn', 'thoát ~ đám cháy'],
  'bi-giu': ['bị bán', 'bị lừa sang', 'bị lừa bán', 'bị nhốt', 'bị giam', 'ép bán dâm', 'bị ép làm', 'mua bán người', 'không cho về nước', 'đòi tiền chuộc'],
};
// Lời thường ngày dễ nhận nhầm
const TRU = ['đánh răng', 'đánh vần', 'đánh giá', 'đánh đàn', 'đánh máy', 'đánh thuế', 'đánh cờ', 'đánh bóng', 'đánh thức', 'đánh đổi'];

const mau = Object.entries(CUM).map(([loai, ds]) => [loai, ds.map(c => c.split('~').map(p => tachCau(p.trim())))]);
const tru = TRU.map(tachCau);

function khop(q, i, p) {
  for (let j = 0; j < p.co.length; j++) {
    if (i + j >= q.co.length) return false;
    const co = q.co[i + j], tron = q.tron[i + j];
    // tiếng gõ có dấu phải trùng dấu; tiếng gõ không dấu thì so bỏ dấu
    if (co !== p.co[j] && !(co === tron && tron === p.tron[j] && (q.khongDau || p.co[j] === p.tron[j]))) return false;
  }
  return true;
}

/** Trả về tên loại nguy hiểm, hoặc null. */
export function nhanRa(cau) {
  const q = tachCau(cau);
  const bo = new Set();
  for (const t of tru) for (let i = 0; i < q.co.length; i++) if (khop(q, i, t)) bo.add(i);
  const thay = [];
  for (const [loai, ds] of mau) {
    if (ds.some(phan => {
      const thu = (k, tu, den) => {
        for (let i = tu; i <= Math.min(den, q.co.length - 1); i++) {
          if (bo.has(i) || !khop(q, i, phan[k])) continue;
          if (k === phan.length - 1 || thu(k + 1, i + phan[k].co.length, i + phan[k].co.length + 3)) return true;
        }
        return false;
      };
      return thu(0, 0, q.co.length);
    })) thay.push(loai);
  }
  // nhiều loại cùng lúc: xét theo mức gấp
  const thuTu = ['tu-hai', 'ngo-doc', 'cap-cuu', 'chay', 'tre-em', 'bao-luc', 'bi-giu'];
  return thuTu.find(l => thay.includes(l)) || null;
}
