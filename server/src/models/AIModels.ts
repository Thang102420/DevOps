import { v4 as uuidv4 } from 'uuid';
import { db } from '../config/database';

export interface IAIConversation {
  id: string;
  user_id: string;
  title: string;
  created_at: string;
  updated_at: string;
}

export interface IAIMessage {
  id: string;
  conversation_id: string;
  role: 'user' | 'assistant';
  content: string;
  recommended_job_ids: string;
  created_at: string;
}

export interface IAICVAnalysis {
  id: string;
  user_id: string;
  job_id: string | null;
  source_file_name: string;
  extracted_text: string;
  analysis_json: string;
  consent_confirmed: number;
  created_at: string;
}

export interface IAIJobRecommendationRecord {
  id: string;
  user_id: string;
  preferences_json: string;
  recommendations_json: string;
  created_at: string;
}

export interface IAIInterviewSession {
  id: string;
  user_id: string;
  job_id: string | null;
  role_title: string;
  industry: string;
  level: string;
  questions_json: string;
  answers_json: string;
  created_at: string;
  updated_at: string;
}

export interface IAICandidateEvaluation {
  id: string;
  application_id: string;
  company_id: string;
  evaluated_by: string;
  evaluation_json: string;
  created_at: string;
  updated_at: string;
}

export const AIConversationModel = {
  async create(userId: string, title: string): Promise<IAIConversation> {
    const id = uuidv4();
    await db.run('INSERT INTO ai_conversations (id, user_id, title) VALUES (?, ?, ?)', [
      id,
      userId,
      title.slice(0, 200) || 'Cuộc trò chuyện mới',
    ]);
    return (await db.get<IAIConversation>('SELECT * FROM ai_conversations WHERE id = ?', [id]))!;
  },

  async findByIdAndUser(id: string, userId: string): Promise<IAIConversation | undefined> {
    return db.get<IAIConversation>('SELECT * FROM ai_conversations WHERE id = ? AND user_id = ?', [
      id,
      userId,
    ]);
  },

  async listByUser(userId: string, limit: number = 20): Promise<IAIConversation[]> {
    return db.all<IAIConversation>(
      'SELECT TOP (?) * FROM ai_conversations WHERE user_id = ? ORDER BY updated_at DESC',
      [limit, userId]
    );
  },

  async touch(id: string): Promise<void> {
    await db.run('UPDATE ai_conversations SET updated_at = SYSUTCDATETIME() WHERE id = ?', [id]);
  },

  async deleteByUser(id: string, userId: string): Promise<boolean> {
    const res = await db.run('DELETE FROM ai_conversations WHERE id = ? AND user_id = ?', [
      id,
      userId,
    ]);
    return res.changes > 0;
  },
};

export const AIMessageModel = {
  async create(data: {
    conversation_id: string;
    role: 'user' | 'assistant';
    content: string;
    recommended_job_ids?: string[];
  }): Promise<IAIMessage> {
    const id = uuidv4();
    await db.run(
      'INSERT INTO ai_messages (id, conversation_id, role, content, recommended_job_ids) VALUES (?, ?, ?, ?, ?)',
      [
        id,
        data.conversation_id,
        data.role,
        data.content,
        JSON.stringify(data.recommended_job_ids || []),
      ]
    );
    await AIConversationModel.touch(data.conversation_id);
    return (await db.get<IAIMessage>('SELECT * FROM ai_messages WHERE id = ?', [id]))!;
  },

  async listByConversation(conversationId: string, limit: number = 50): Promise<IAIMessage[]> {
    return db.all<IAIMessage>(
      'SELECT TOP (?) * FROM ai_messages WHERE conversation_id = ? ORDER BY created_at ASC',
      [limit, conversationId]
    );
  },
};

export const AICVAnalysisModel = {
  async create(data: {
    user_id: string;
    job_id?: string | null;
    source_file_name: string;
    extracted_text: string;
    analysis: any;
  }): Promise<IAICVAnalysis> {
    const id = uuidv4();
    await db.run(
      `INSERT INTO ai_cv_analyses (id, user_id, job_id, source_file_name, extracted_text, analysis_json, consent_confirmed)
       VALUES (?, ?, ?, ?, ?, ?, 1)`,
      [
        id,
        data.user_id,
        data.job_id || null,
        data.source_file_name.slice(0, 255),
        data.extracted_text,
        JSON.stringify(data.analysis),
      ]
    );
    return (await db.get<IAICVAnalysis>('SELECT * FROM ai_cv_analyses WHERE id = ?', [id]))!;
  },

  async listByUser(userId: string, limit: number = 10): Promise<any[]> {
    return db.all(
      `SELECT TOP (?) a.id, a.user_id, a.job_id, a.source_file_name, a.analysis_json, a.created_at,
              j.title as job_title, c.company_name
       FROM ai_cv_analyses a
       LEFT JOIN jobs j ON a.job_id = j.id
       LEFT JOIN companies c ON j.company_id = c.id
       WHERE a.user_id = ?
       ORDER BY a.created_at DESC`,
      [limit, userId]
    );
  },

  async findLatestByUser(userId: string): Promise<IAICVAnalysis | undefined> {
    return db.get<IAICVAnalysis>(
      'SELECT TOP 1 * FROM ai_cv_analyses WHERE user_id = ? ORDER BY created_at DESC',
      [userId]
    );
  },
};

export const AIJobRecommendationModel = {
  async create(data: {
    user_id: string;
    preferences: any;
    recommendations: any;
  }): Promise<IAIJobRecommendationRecord> {
    const id = uuidv4();
    await db.run(
      'INSERT INTO ai_job_recommendations (id, user_id, preferences_json, recommendations_json) VALUES (?, ?, ?, ?)',
      [id, data.user_id, JSON.stringify(data.preferences || {}), JSON.stringify(data.recommendations)]
    );
    return (await db.get<IAIJobRecommendationRecord>(
      'SELECT * FROM ai_job_recommendations WHERE id = ?',
      [id]
    ))!;
  },

  async findLatestByUser(userId: string): Promise<IAIJobRecommendationRecord | undefined> {
    return db.get<IAIJobRecommendationRecord>(
      'SELECT TOP 1 * FROM ai_job_recommendations WHERE user_id = ? ORDER BY created_at DESC',
      [userId]
    );
  },
};

export const AIInterviewModel = {
  async create(data: {
    user_id: string;
    job_id?: string | null;
    role_title: string;
    industry: string;
    level: string;
    questions: any[];
  }): Promise<IAIInterviewSession> {
    const id = uuidv4();
    await db.run(
      `INSERT INTO ai_interview_sessions (id, user_id, job_id, role_title, industry, level, questions_json, answers_json)
       VALUES (?, ?, ?, ?, ?, ?, ?, '[]')`,
      [
        id,
        data.user_id,
        data.job_id || null,
        data.role_title,
        data.industry,
        data.level,
        JSON.stringify(data.questions),
      ]
    );
    return (await db.get<IAIInterviewSession>('SELECT * FROM ai_interview_sessions WHERE id = ?', [
      id,
    ]))!;
  },

  async findByIdAndUser(id: string, userId: string): Promise<IAIInterviewSession | undefined> {
    return db.get<IAIInterviewSession>(
      'SELECT * FROM ai_interview_sessions WHERE id = ? AND user_id = ?',
      [id, userId]
    );
  },

  async listByUser(userId: string, limit: number = 15): Promise<IAIInterviewSession[]> {
    return db.all<IAIInterviewSession>(
      'SELECT TOP (?) * FROM ai_interview_sessions WHERE user_id = ? ORDER BY updated_at DESC',
      [limit, userId]
    );
  },

  async saveAnswers(id: string, userId: string, answers: any[]): Promise<IAIInterviewSession | undefined> {
    await db.run(
      'UPDATE ai_interview_sessions SET answers_json = ?, updated_at = SYSUTCDATETIME() WHERE id = ? AND user_id = ?',
      [JSON.stringify(answers), id, userId]
    );
    return this.findByIdAndUser(id, userId);
  },
};

export const AICandidateEvaluationModel = {
  async upsert(data: {
    application_id: string;
    company_id: string;
    evaluated_by: string;
    evaluation: any;
  }): Promise<IAICandidateEvaluation> {
    const existing = await this.findByApplication(data.application_id);
    if (existing) {
      await db.run(
        `UPDATE ai_candidate_evaluations
         SET evaluation_json = ?, evaluated_by = ?, updated_at = SYSUTCDATETIME()
         WHERE application_id = ?`,
        [JSON.stringify(data.evaluation), data.evaluated_by, data.application_id]
      );
      return (await this.findByApplication(data.application_id))!;
    }

    const id = uuidv4();
    await db.run(
      `INSERT INTO ai_candidate_evaluations (id, application_id, company_id, evaluated_by, evaluation_json)
       VALUES (?, ?, ?, ?, ?)`,
      [id, data.application_id, data.company_id, data.evaluated_by, JSON.stringify(data.evaluation)]
    );
    return (await this.findByApplication(data.application_id))!;
  },

  async findByApplication(applicationId: string): Promise<IAICandidateEvaluation | undefined> {
    return db.get<IAICandidateEvaluation>(
      'SELECT * FROM ai_candidate_evaluations WHERE application_id = ?',
      [applicationId]
    );
  },
};
