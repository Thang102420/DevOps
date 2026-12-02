import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  User,
  Phone,
  MapPin,
  FileText,
  Upload,
  Plus,
  Trash2,
  Save,
  CheckCircle,
  Briefcase,
  Sparkles,
  ExternalLink
} from 'lucide-react';
import useAuthStore from '@/store/authStore';
import { profileService } from '@/services/profileService';
import Spinner from '@/components/common/Spinner';
import toast from 'react-hot-toast';

interface ExperienceItem {
  company: string;
  position: string;
  from: string;
  to: string;
  description: string;
}

const ProfilePage: React.FC = () => {
  const { user, profile, updateProfile } = useAuthStore();

  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [location, setLocation] = useState('');
  const [bio, setBio] = useState('');
  const [skills, setSkills] = useState<string[]>([]);
  const [newSkill, setNewSkill] = useState('');
  const [experience, setExperience] = useState<ExperienceItem[]>([]);
  const [cvUrl, setCvUrl] = useState('');
  const [education, setEducation] = useState('');
  const [major, setMajor] = useState('');
  const [expectedSalary, setExpectedSalary] = useState('');

  const [saving, setSaving] = useState(false);
  const [uploadingCV, setUploadingCV] = useState(false);

  const parseJsonList = <T,>(raw: unknown): T[] => {
    if (Array.isArray(raw)) return raw as T[];
    if (typeof raw === 'string' && raw.trim()) {
      try {
        const parsed = JSON.parse(raw);
        return Array.isArray(parsed) ? parsed : [];
      } catch {
        return [];
      }
    }
    return [];
  };

  useEffect(() => {
    if (profile) {
      setFullName(profile.full_name || '');
      setPhone(profile.phone || '');
      setLocation(profile.location || '');
      setBio(profile.bio || '');
      setSkills(parseJsonList<string>(profile.skills));
      setExperience(parseJsonList<{ company: string; position: string; from: string; to: string; description: string }>(profile.experience));
      setCvUrl(profile.cv_url || '');
      setEducation(profile.education || '');
      setMajor(profile.major || '');
      setExpectedSalary(profile.expected_salary ? String(profile.expected_salary) : '');
    }
  }, [profile]);

  const handleAddSkill = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSkill.trim()) return;
    if (skills.includes(newSkill.trim())) {
      toast.error('Kỹ năng đã tồn tại.');
      return;
    }
    setSkills([...skills, newSkill.trim()]);
    setNewSkill('');
  };

  const handleRemoveSkill = (skillToRemove: string) => {
    setSkills(skills.filter((s) => s !== skillToRemove));
  };

  const handleAddExperience = () => {
    setExperience([
      ...experience,
      {
        company: '',
        position: '',
        from: '',
        to: '',
        description: '',
      },
    ]);
  };

  const handleUpdateExperience = (index: number, field: keyof ExperienceItem, value: string) => {
    const updated = [...experience];
    updated[index][field] = value;
    setExperience(updated);
  };

  const handleRemoveExperience = (index: number) => {
    setExperience(experience.filter((_, i) => i !== index));
  };

  const handleCVUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files || e.target.files.length === 0) return;
    const file = e.target.files[0];

    const formData = new FormData();
    formData.append('cv', file);

    try {
      setUploadingCV(true);
      const res = await profileService.uploadCV(formData);
      setCvUrl(res.cv_url);
      if (profile) {
        updateProfile({ ...profile, cv_url: res.cv_url });
      }
      toast.success('Tải lên CV thành công!');
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Không thể upload CV.');
    } finally {
      setUploadingCV(false);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSaving(true);
      const res = await profileService.updateProfile({
        full_name: fullName,
        phone,
        location,
        bio,
        skills,
        experience,
        education,
        major,
        expected_salary: expectedSalary ? Number(expectedSalary) : undefined,
      });
      updateProfile(res.profile);
      toast.success('Lưu thông tin hồ sơ thành công!');
    } catch (err: any) {
      toast.error('Không thể cập nhật hồ sơ.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 md:py-12">
      {/* Page Header */}
      <div className="mb-8">
        <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-900 dark:text-white">
          Quản lý Hồ sơ Ứng viên
        </h1>
        <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
          Cập nhật thông tin chuyên môn đầy đủ để thu hút các nhà tuyển dụng hàng đầu
        </p>
      </div>

      <form onSubmit={handleSaveProfile} className="space-y-8">
        {/* Basic Info Card */}
        <div className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-2xl p-6 sm:p-8 shadow-sm space-y-6">
          <h2 className="text-base font-bold text-gray-900 dark:text-white flex items-center gap-2">
            <User className="w-5 h-5 text-primary-600" />
            <span>Thông tin cá nhân</span>
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="profile-full-name" className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5 uppercase tracking-wider">
                Họ và tên
              </label>
              <input
                id="profile-full-name"
                name="full_name"
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Nguyễn Văn A"
                className="w-full px-3.5 py-2.5 text-sm bg-gray-50 dark:bg-gray-800/80 border border-gray-200 dark:border-gray-700 rounded-xl focus:ring-2 focus:ring-primary-500 outline-none text-gray-900 dark:text-white"
              />
            </div>

            <div>
              <label htmlFor="profile-phone" className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5 uppercase tracking-wider">
                Số điện thoại
              </label>
              <input
                id="profile-phone"
                name="phone"
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="0912 345 678"
                className="w-full px-3.5 py-2.5 text-sm bg-gray-50 dark:bg-gray-800/80 border border-gray-200 dark:border-gray-700 rounded-xl focus:ring-2 focus:ring-primary-500 outline-none text-gray-900 dark:text-white"
              />
            </div>

            <div>
              <label htmlFor="profile-email" className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5 uppercase tracking-wider">
                Email tài khoản
              </label>
              <input
                id="profile-email"
                name="email"
                type="email"
                disabled
                value={user?.email || ''}
                className="w-full px-3.5 py-2.5 text-sm bg-gray-100 dark:bg-gray-800/40 border border-gray-200 dark:border-gray-700 rounded-xl text-gray-500 cursor-not-allowed"
              />
            </div>

            <div>
              <label htmlFor="profile-location" className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5 uppercase tracking-wider">
                Địa điểm (Tỉnh / Thành phố)
              </label>
              <input
                id="profile-location"
                name="location"
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="Hà Nội, Việt Nam"
                className="w-full px-3.5 py-2.5 text-sm bg-gray-50 dark:bg-gray-800/80 border border-gray-200 dark:border-gray-700 rounded-xl focus:ring-2 focus:ring-primary-500 outline-none text-gray-900 dark:text-white"
              />
            </div>

            <div>
              <label htmlFor="profile-education" className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5 uppercase tracking-wider">
                Trình độ học vấn
              </label>
              <input
                id="profile-education"
                name="education"
                type="text"
                value={education}
                onChange={(e) => setEducation(e.target.value)}
                placeholder="Cử nhân / Kỹ sư CNTT"
                className="w-full px-3.5 py-2.5 text-sm bg-gray-50 dark:bg-gray-800/80 border border-gray-200 dark:border-gray-700 rounded-xl focus:ring-2 focus:ring-primary-500 outline-none text-gray-900 dark:text-white"
              />
            </div>

            <div>
              <label htmlFor="profile-major" className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5 uppercase tracking-wider">
                Chuyên ngành
              </label>
              <input
                id="profile-major"
                name="major"
                type="text"
                value={major}
                onChange={(e) => setMajor(e.target.value)}
                placeholder="Khoa học máy tính"
                className="w-full px-3.5 py-2.5 text-sm bg-gray-50 dark:bg-gray-800/80 border border-gray-200 dark:border-gray-700 rounded-xl focus:ring-2 focus:ring-primary-500 outline-none text-gray-900 dark:text-white"
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="profile-expected-salary" className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5 uppercase tracking-wider">
                Mức lương mong muốn (VNĐ / tháng)
              </label>
              <input
                id="profile-expected-salary"
                name="expected_salary"
                type="number"
                value={expectedSalary}
                onChange={(e) => setExpectedSalary(e.target.value)}
                placeholder="20000000"
                className="w-full px-3.5 py-2.5 text-sm bg-gray-50 dark:bg-gray-800/80 border border-gray-200 dark:border-gray-700 rounded-xl focus:ring-2 focus:ring-primary-500 outline-none text-gray-900 dark:text-white"
              />
            </div>
          </div>

          <div>
            <label htmlFor="profile-bio" className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5 uppercase tracking-wider">
              Giới thiệu bản thân (Bio)
            </label>
            <textarea
              id="profile-bio"
              name="bio"
              rows={3}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Tóm tắt ngắn gọn kinh nghiệm, thế mạnh và định hướng nghề nghiệp của bạn..."
              className="w-full px-3.5 py-2.5 text-sm bg-gray-50 dark:bg-gray-800/80 border border-gray-200 dark:border-gray-700 rounded-xl focus:ring-2 focus:ring-primary-500 outline-none text-gray-900 dark:text-white"
            />
          </div>
        </div>

        {/* CV Upload Card */}
        <div className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-2xl p-6 sm:p-8 shadow-sm space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <h2 className="text-base font-bold text-gray-900 dark:text-white flex items-center gap-2">
              <FileText className="w-5 h-5 text-primary-600" />
              <span>Đính kèm hồ sơ CV (PDF / DOCX)</span>
            </h2>
            <div className="flex items-center gap-2">
              <Link
                to="/ai/cv-analyzer"
                className="px-3 py-1.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>AI Phân tích CV</span>
              </Link>
              <Link
                to="/ai/recommendations"
                className="px-3 py-1.5 rounded-xl bg-primary-50 hover:bg-primary-100 dark:bg-primary-950/40 text-primary-700 dark:text-primary-300 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>AI Gợi ý việc làm</span>
              </Link>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-4 bg-gray-50 dark:bg-gray-800/60 rounded-xl border border-dashed border-gray-200 dark:border-gray-700">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-primary-100 dark:bg-primary-950/60 text-primary-600 flex items-center justify-center">
                <FileText className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs font-semibold text-gray-800 dark:text-gray-200">
                  {cvUrl ? 'Đã có file CV đính kèm' : 'Chưa có file CV'}
                </p>
                <p className="text-[11px] text-gray-500">Chấp nhận file định dạng PDF, DOCX (Dung lượng &lt; 10MB)</p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              {cvUrl && (
                <a
                  href={cvUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3 py-1.5 bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-200 text-xs font-semibold rounded-lg flex items-center gap-1 hover:bg-gray-300 transition-colors"
                >
                  <span>Xem CV</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              )}

              <label className="cursor-pointer px-4 py-2 bg-primary-600 hover:bg-primary-700 text-white text-xs font-semibold rounded-xl flex items-center gap-2 transition-colors">
                {uploadingCV ? <Spinner size="sm" /> : <Upload className="w-3.5 h-3.5" />}
                <span>{cvUrl ? 'Tải CV mới' : 'Tải lên CV'}</span>
                <input
                  type="file"
                  accept=".pdf,.doc,.docx"
                  onChange={handleCVUpload}
                  disabled={uploadingCV}
                  className="hidden"
                />
              </label>
            </div>
          </div>
        </div>

        {/* Skills Card */}
        <div className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-2xl p-6 sm:p-8 shadow-sm space-y-4">
          <h2 className="text-base font-bold text-gray-900 dark:text-white flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-primary-600" />
            <span>Kỹ năng chuyên môn</span>
          </h2>

          <div className="flex gap-2">
            <input
              id="profile-new-skill"
              name="new_skill"
              aria-label="Kỹ năng chuyên môn mới"
              type="text"
              value={newSkill}
              onChange={(e) => setNewSkill(e.target.value)}
              placeholder="Nhập kỹ năng (ví dụ: React, TypeScript, Figma...)"
              className="flex-1 px-3.5 py-2 text-xs bg-gray-50 dark:bg-gray-800/80 border border-gray-200 dark:border-gray-700 rounded-xl focus:ring-2 focus:ring-primary-500 outline-none text-gray-900 dark:text-white"
            />
            <button
              type="button"
              onClick={handleAddSkill}
              className="px-4 py-2 bg-gray-800 text-white dark:bg-gray-700 rounded-xl text-xs font-semibold hover:bg-black transition-colors flex items-center gap-1.5"
            >
              <Plus className="w-3.5 h-3.5" /> Thêm
            </button>
          </div>

          <div className="flex flex-wrap gap-2 pt-2">
            {skills.map((skill) => (
              <span
                key={skill}
                className="inline-flex items-center gap-1 px-3 py-1.5 bg-primary-50 dark:bg-primary-950/40 text-primary-700 dark:text-primary-300 text-xs font-medium rounded-xl border border-primary-200/50 dark:border-primary-800/40"
              >
                {skill}
                <button
                  type="button"
                  onClick={() => handleRemoveSkill(skill)}
                  className="hover:text-red-500 transition-colors ml-1"
                >
                  ×
                </button>
              </span>
            ))}
          </div>
        </div>

        {/* Work Experience Card */}
        <div className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-2xl p-6 sm:p-8 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-gray-900 dark:text-white flex items-center gap-2">
              <Briefcase className="w-5 h-5 text-primary-600" />
              <span>Kinh nghiệm làm việc</span>
            </h2>
            <button
              type="button"
              onClick={handleAddExperience}
              className="inline-flex items-center gap-1 text-xs font-semibold text-primary-600 hover:text-primary-700"
            >
              <Plus className="w-3.5 h-3.5" /> Thêm kinh nghiệm
            </button>
          </div>

          <div className="space-y-4">
            {experience.map((exp, idx) => (
              <div
                key={idx}
                className="p-4 bg-gray-50 dark:bg-gray-800/50 rounded-xl border border-gray-200 dark:border-gray-700 space-y-3 relative group"
              >
                <button
                  type="button"
                  onClick={() => handleRemoveExperience(idx)}
                  className="absolute top-3 right-3 text-gray-400 hover:text-red-500 transition-colors"
                  title="Xóa mục này"
                >
                  <Trash2 className="w-4 h-4" />
                </button>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pr-8">
                  <div>
                    <label className="block text-[11px] font-semibold text-gray-600 dark:text-gray-400 mb-1">
                      Công ty
                    </label>
                    <input
                      type="text"
                      value={exp.company}
                      onChange={(e) => handleUpdateExperience(idx, 'company', e.target.value)}
                      placeholder="Tên công ty"
                      className="w-full px-3 py-1.5 text-xs bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-lg outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-gray-600 dark:text-gray-400 mb-1">
                      Vị trí đảm nhiệm
                    </label>
                    <input
                      type="text"
                      value={exp.position}
                      onChange={(e) => handleUpdateExperience(idx, 'position', e.target.value)}
                      placeholder="Senior Frontend Developer"
                      className="w-full px-3 py-1.5 text-xs bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-lg outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-gray-600 dark:text-gray-400 mb-1">
                      Từ năm
                    </label>
                    <input
                      type="text"
                      value={exp.from}
                      onChange={(e) => handleUpdateExperience(idx, 'from', e.target.value)}
                      placeholder="2021"
                      className="w-full px-3 py-1.5 text-xs bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-lg outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-gray-600 dark:text-gray-400 mb-1">
                      Đến năm
                    </label>
                    <input
                      type="text"
                      value={exp.to}
                      onChange={(e) => handleUpdateExperience(idx, 'to', e.target.value)}
                      placeholder="Hiện tại"
                      className="w-full px-3 py-1.5 text-xs bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-lg outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-gray-600 dark:text-gray-400 mb-1">
                    Mô tả công việc & thành tựu
                  </label>
                  <textarea
                    rows={2}
                    value={exp.description}
                    onChange={(e) => handleUpdateExperience(idx, 'description', e.target.value)}
                    placeholder="Những dự án và đóng góp chính của bạn..."
                    className="w-full px-3 py-1.5 text-xs bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-lg outline-none"
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Submit Bar */}
        <div className="flex justify-end pt-4">
          <button
            type="submit"
            disabled={saving}
            className="px-8 py-3 bg-primary-600 hover:bg-primary-700 text-white font-semibold rounded-xl shadow-lg shadow-primary-500/25 flex items-center gap-2 text-sm transition-all"
          >
            {saving ? <Spinner size="sm" /> : <Save className="w-4 h-4" />}
            <span>Lưu tất cả thay đổi</span>
          </button>
        </div>
      </form>
    </div>
  );
};

export default ProfilePage;

