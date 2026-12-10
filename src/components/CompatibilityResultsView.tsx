import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  CheckCircle2,
  Heart,
  Info,
  MessageCircleHeart,
  RotateCcw,
  Send,
  Share2,
  Sparkles,
} from 'lucide-react';
import type {
  CompatibilityCategoryId,
  CompatibilityComparisonReport,
  CompatibilityTestSession,
  Couple,
  UserProfile,
} from '../types/falex';
import {
  AnimatedScoreRing,
  CompatibilityCategoryIcon,
} from './CompatibilityIllustrations';

type ResultsSectionTab = 'categories' | 'shared' | 'similar' | 'differences' | 'prompts';

export const CompatibilityResultsView: React.FC<{
  profile: UserProfile;
  couple: Couple;
  session: CompatibilityTestSession;
  report: CompatibilityComparisonReport;
  sharingToChat: boolean;
  onShareInChat: () => void;
  onShareExternal: () => void;
  onRetakeTest: () => void;
}> = ({
  profile,
  couple,
  session,
  report,
  sharingToChat,
  onShareInChat,
  onShareExternal,
  onRetakeTest,
}) => {
  const [activeTab, setActiveTab] = useState<ResultsSectionTab>('categories');
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState<
    CompatibilityCategoryId | 'all'
  >('all');
  const [showScoringInfo, setShowScoringInfo] = useState(false);

  const isP1 = couple.partner1Id === profile.uid;
  const myName = isP1 ? couple.partner1Name : couple.partner2Name;
  const myPhoto = isP1 ? couple.partner1Photo : couple.partner2Photo;
  const partnerName = isP1 ? couple.partner2Name : couple.partner1Name;
  const partnerPhoto = isP1 ? couple.partner2Photo : couple.partner1Photo;

  const completedLabel = useMemo(() => {
    const ts = session.completedAt || session.updatedAt;
    if (!ts?.toDate) return `Attempt #${session.attemptNumber}`;
    return `Attempt #${session.attemptNumber} · ${ts.toDate().toLocaleDateString(undefined, {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    })}`;
  }, [session.attemptNumber, session.completedAt, session.updatedAt]);

  const filterItems = <T extends { question: { categoryId: CompatibilityCategoryId } }>(
    list: T[]
  ) =>
    selectedCategoryFilter === 'all'
      ? list
      : list.filter((item) => item.question.categoryId === selectedCategoryFilter);

  const filteredShared = filterItems(report.sharedInterests);
  const filteredSimilar = filterItems(report.similarPreferences);
  const filteredDifferences = filterItems(report.differencesAndTopics);

  return (
    <div className="space-y-6">
      {/* Animated Hero Score Presentation */}
      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
        className="relative rounded-3xl overflow-hidden bg-gradient-to-br from-theme-elevated via-theme-card to-theme-bg-end border border-white/10 p-6 sm:p-8 shadow-2xl"
      >
        <div
          className="absolute -top-24 -right-24 w-64 h-64 rounded-full bg-radial from-theme-accent/25 via-theme-accent/5 to-transparent pointer-events-none"
          aria-hidden="true"
        />
        <div
          className="absolute -bottom-24 -left-24 w-64 h-64 rounded-full bg-radial from-theme-accent2/25 via-theme-accent2/5 to-transparent pointer-events-none"
          aria-hidden="true"
        />

        <div className="relative z-10 flex flex-col lg:flex-row items-center gap-7 lg:gap-10">
          <div className="shrink-0 flex flex-col items-center">
            <AnimatedScoreRing score={report.overallScore} />
          </div>

          <div className="flex-1 text-center lg:text-left space-y-4">
            <div className="flex items-center justify-center lg:justify-start gap-3">
              <img
                src={myPhoto}
                alt={myName}
                referrerPolicy="no-referrer"
                className="w-10 h-10 rounded-full object-cover border-2 border-theme-accent"
              />
              <Heart className="w-4 h-4 text-theme-accent fill-theme-accent" />
              <img
                src={partnerPhoto}
                alt={partnerName}
                referrerPolicy="no-referrer"
                className="w-10 h-10 rounded-full object-cover border-2 border-theme-accent2"
              />
              <span className="text-xs text-theme-muted">{completedLabel}</span>
            </div>

            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-semibold text-theme-text">
                {report.summaryHeadline}
              </h2>
              <p className="mt-2 text-sm sm:text-base text-theme-muted leading-relaxed">
                {report.summaryReflection}
              </p>
            </div>

            {/* Unboxed Summary Metrics */}
            <div className="grid grid-cols-3 gap-3 pt-1">
              <div className="rounded-2xl bg-theme-bg/60 border border-white/10 p-3 text-center">
                <div className="font-display text-xl font-bold text-theme-accent tabular-nums">
                  {report.sharedInterests.length}
                </div>
                <div className="text-[11px] text-theme-muted">Exact Matches</div>
              </div>
              <div className="rounded-2xl bg-theme-bg/60 border border-white/10 p-3 text-center">
                <div className="font-display text-xl font-bold text-theme-accent2 tabular-nums">
                  {report.similarPreferences.length}
                </div>
                <div className="text-[11px] text-theme-muted">Similar Vibes</div>
              </div>
              <div className="rounded-2xl bg-theme-bg/60 border border-white/10 p-3 text-center">
                <div className="font-display text-xl font-bold text-theme-text tabular-nums">
                  {report.differencesAndTopics.length}
                </div>
                <div className="text-[11px] text-theme-muted">Topics to Explore</div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-wrap items-center justify-center lg:justify-start gap-2.5 pt-1">
              <button
                type="button"
                disabled={sharingToChat}
                onClick={onShareInChat}
                className="min-h-[44px] px-4 rounded-2xl bg-gradient-to-r from-theme-accent to-theme-accent2 text-xs sm:text-sm font-semibold text-white inline-flex items-center gap-2 shadow-lg shadow-theme-accent/25 hover:opacity-95 disabled:opacity-60 whitespace-nowrap shrink-0"
              >
                <Send className="w-4 h-4" />
                <span>{sharingToChat ? 'Sharing...' : 'Share in Couple Chat'}</span>
              </button>

              <button
                type="button"
                onClick={onShareExternal}
                className="min-h-[44px] px-4 rounded-2xl bg-white/8 border border-white/15 text-xs sm:text-sm font-medium text-theme-text inline-flex items-center gap-2 hover:bg-white/12 whitespace-nowrap shrink-0"
              >
                <Share2 className="w-4 h-4 text-theme-accent" />
                <span>Share Summary</span>
              </button>

              <button
                type="button"
                onClick={onRetakeTest}
                className="min-h-[44px] px-4 rounded-2xl bg-white/8 border border-white/15 text-xs sm:text-sm font-medium text-theme-text inline-flex items-center gap-2 hover:bg-white/12 whitespace-nowrap shrink-0"
              >
                <RotateCcw className="w-4 h-4 text-theme-accent2" />
                <span>Retake Test</span>
              </button>
            </div>
          </div>
        </div>

        {/* Transparent Scoring Disclaimer */}
        <div className="relative z-10 mt-6 pt-4 border-t border-white/10">
          <button
            type="button"
            onClick={() => setShowScoringInfo((v) => !v)}
            className="text-xs text-theme-muted hover:text-theme-text inline-flex items-center gap-1.5"
          >
            <Info className="w-3.5 h-3.5 text-theme-accent shrink-0" />
            <span>
              {showScoringInfo
                ? 'Hide transparent comparison formula'
                : 'How your score is calculated · Reflection guide, not a prediction'}
            </span>
          </button>

          {showScoringInfo && (
            <p className="mt-2.5 text-xs text-theme-muted leading-relaxed">
              Every question uses transparent answer-comparison rules: choosing the exact same option awards 100%, choosing a closely aligned preference in the same style group awards 70%, and choosing different styles contributes 35% baseline appreciation—then averaged equally across all 8 categories (80 questions total). This reflection is designed to celebrate similarities and spark warm conversations, not to act as a scientific measurement or predict relationship success.
            </p>
          )}
        </div>
      </motion.section>

      {/* Section Filter Tabs */}
      <div className="flex items-center gap-1.5 p-1.5 rounded-2xl bg-theme-card border border-white/10 overflow-x-auto">
        {(
          [
            { id: 'categories', label: '8 Categories' },
            { id: 'shared', label: `Shared (${report.sharedInterests.length})` },
            { id: 'similar', label: `Similar (${report.similarPreferences.length})` },
            { id: 'differences', label: `Differences (${report.differencesAndTopics.length})` },
            { id: 'prompts', label: 'Talk Prompts' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`min-h-[42px] px-3.5 rounded-xl text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 transition-colors ${
              activeTab === tab.id
                ? 'bg-gradient-to-r from-theme-accent to-theme-accent2 text-white shadow'
                : 'text-theme-muted hover:text-theme-text'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Category Filter Strip for Item Views */}
      {(activeTab === 'shared' || activeTab === 'similar' || activeTab === 'differences') && (
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => setSelectedCategoryFilter('all')}
            className={`min-h-[38px] px-3 rounded-xl text-xs font-medium whitespace-nowrap shrink-0 border transition-colors ${
              selectedCategoryFilter === 'all'
                ? 'bg-theme-elevated border-theme-accent/50 text-theme-text'
                : 'bg-theme-card border-white/10 text-theme-muted'
            }`}
          >
            All Categories
          </button>
          {report.categoryScores.map((cat) => (
            <button
              key={cat.categoryId}
              type="button"
              onClick={() => setSelectedCategoryFilter(cat.categoryId)}
              className={`min-h-[38px] px-3 rounded-xl text-xs font-medium whitespace-nowrap shrink-0 border transition-colors ${
                selectedCategoryFilter === cat.categoryId
                  ? 'bg-theme-elevated border-theme-accent/50 text-theme-text'
                  : 'bg-theme-card border-white/10 text-theme-muted'
              }`}
            >
              {cat.shortTitle}
            </button>
          ))}
        </div>
      )}

      {/* TAB 1: 8 CATEGORY SCORES */}
      {activeTab === 'categories' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {report.categoryScores.map((cat, idx) => (
            <motion.div
              key={cat.categoryId}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.04, duration: 0.25 }}
              className="rounded-3xl bg-theme-card border border-white/10 p-5 space-y-3"
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-theme-accent/20 to-theme-accent2/20 border border-theme-accent/30 flex items-center justify-center text-theme-accent shrink-0">
                    <CompatibilityCategoryIcon categoryId={cat.categoryId} />
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-display text-base font-semibold text-theme-text truncate">
                      {cat.title}
                    </h3>
                    <p className="text-xs text-theme-muted truncate">{cat.highlight}</p>
                  </div>
                </div>
                <span className="font-display text-2xl font-bold text-theme-accent tabular-nums shrink-0">
                  {cat.score}%
                </span>
              </div>

              <div className="h-2.5 w-full rounded-full bg-theme-bg overflow-hidden">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${cat.score}%` }}
                  transition={{ duration: 0.7, delay: idx * 0.05, ease: [0.16, 1, 0.3, 1] }}
                  className="h-full rounded-full bg-gradient-to-r from-theme-accent to-theme-accent2"
                />
              </div>

              <div className="flex items-center gap-2 text-xs text-theme-muted tabular-nums">
                <span>{cat.exactMatches} exact</span>
                <span aria-hidden="true">·</span>
                <span>{cat.similarPreferences} similar</span>
                <span aria-hidden="true">·</span>
                <span>{cat.differences} to explore</span>
              </div>
            </motion.div>
          ))}
        </div>
      )}

      {/* TAB 2: SHARED INTERESTS */}
      {activeTab === 'shared' && (
        <div className="space-y-3">
          {filteredShared.length === 0 ? (
            <div className="rounded-3xl bg-theme-card border border-white/10 p-8 text-center">
              <Heart className="w-8 h-8 text-theme-accent/60 mx-auto mb-2" />
              <p className="text-sm font-medium text-theme-text">
                No exact matches in this filter — check Similar Preferences or All Categories!
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {filteredShared.map((item) => (
                <div
                  key={item.question.id}
                  className="rounded-3xl bg-theme-card border border-theme-accent/30 p-5 space-y-2.5"
                >
                  <div className="flex items-center justify-between gap-2 text-xs text-theme-muted">
                    <span className="text-theme-accent font-medium">{item.question.topic}</span>
                    <span>100% Exact Match</span>
                  </div>
                  <p className="text-sm font-semibold text-theme-text">{item.question.prompt}</p>
                  <div className="rounded-2xl bg-theme-bg/80 border border-theme-accent/25 p-3.5 flex items-start gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-theme-accent shrink-0 mt-0.5" />
                    <p className="text-xs sm:text-sm text-theme-text leading-relaxed">
                      You both chose: {item.myChoice.label}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: SIMILAR PREFERENCES */}
      {activeTab === 'similar' && (
        <div className="space-y-3">
          {filteredSimilar.length === 0 ? (
            <div className="rounded-3xl bg-theme-card border border-white/10 p-8 text-center">
              <Sparkles className="w-8 h-8 text-theme-accent2/60 mx-auto mb-2" />
              <p className="text-sm font-medium text-theme-text">
                No partial cluster matches in this filter — you either matched identically or had distinct styles!
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {filteredSimilar.map((item) => (
                <div
                  key={item.question.id}
                  className="rounded-3xl bg-theme-card border border-theme-accent2/30 p-5 space-y-3"
                >
                  <div className="flex items-center justify-between gap-2 text-xs text-theme-muted">
                    <span className="text-theme-accent2 font-medium">{item.question.topic}</span>
                    <span>70% Aligned Style</span>
                  </div>
                  <p className="text-sm font-semibold text-theme-text">{item.question.prompt}</p>
                  <div className="space-y-2 text-xs">
                    <div className="rounded-xl bg-theme-bg/70 p-3">
                      <span className="font-semibold text-theme-accent">{myName}: </span>
                      <span className="text-theme-text">{item.myChoice.label}</span>
                    </div>
                    <div className="rounded-xl bg-theme-bg/70 p-3">
                      <span className="font-semibold text-theme-accent2">{partnerName}: </span>
                      <span className="text-theme-text">{item.partnerChoice.label}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 4: DIFFERENCES & DISCUSSION TOPICS */}
      {activeTab === 'differences' && (
        <div className="space-y-3">
          <div className="rounded-2xl bg-theme-elevated/70 border border-white/10 p-4 text-xs sm:text-sm text-theme-muted leading-relaxed">
            Different answers highlight unique strengths you each bring into the relationship. Use these gentle discussion topics to appreciate how your partner sees the world.
          </div>

          {filteredDifferences.length === 0 ? (
            <div className="rounded-3xl bg-theme-card border border-white/10 p-8 text-center">
              <Heart className="w-8 h-8 text-theme-accent mx-auto mb-2" />
              <p className="text-sm font-medium text-theme-text">
                You aligned closely on every question in this filter!
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {filteredDifferences.map((item) => (
                <div
                  key={item.question.id}
                  className="rounded-3xl bg-theme-card border border-white/10 p-5 space-y-3"
                >
                  <div className="flex items-center justify-between gap-2 text-xs text-theme-muted">
                    <span className="text-theme-accent font-medium">{item.question.topic}</span>
                    <span>Opportunity to Learn</span>
                  </div>
                  <p className="text-sm font-semibold text-theme-text">{item.question.prompt}</p>

                  <div className="space-y-2 text-xs">
                    <div className="rounded-xl bg-theme-bg/75 p-3">
                      <span className="font-semibold text-theme-accent">{myName}: </span>
                      <span className="text-theme-text">{item.myChoice.label}</span>
                    </div>
                    <div className="rounded-xl bg-theme-bg/75 p-3">
                      <span className="font-semibold text-theme-accent2">{partnerName}: </span>
                      <span className="text-theme-text">{item.partnerChoice.label}</span>
                    </div>
                  </div>

                  <p className="text-xs text-theme-muted leading-relaxed pt-1">
                    {item.question.conversationStarter}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 5: PERSONALIZED CONVERSATION SUGGESTIONS */}
      {activeTab === 'prompts' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {report.conversationSuggestions.map((prompt) => (
            <div
              key={prompt.id}
              className="rounded-3xl bg-theme-card border border-white/10 p-5 space-y-3"
            >
              <div className="flex items-center gap-2 text-xs text-theme-accent font-medium">
                <MessageCircleHeart className="w-4 h-4 shrink-0" />
                <span>{prompt.categoryTitle}</span>
                <span aria-hidden="true">·</span>
                <span className="text-theme-muted">{prompt.topic}</span>
              </div>
              <p className="text-sm text-theme-text leading-relaxed">{prompt.suggestion}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
