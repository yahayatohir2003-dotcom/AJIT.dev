import { motion } from 'framer-motion';
import { skillCategories } from '../config/portfolioData';
import { getSkillIcon } from './Icons';
import { SectionHeader } from './SectionHeader';

export function Skills() {
  return (
    <section id="skills" className="relative border-t border-line/70 py-24 lg:py-32">
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <SectionHeader
          kicker="02 / Technical Stack"
          title="Tools, Languages & Infrastructure."
          description="Practical technologies I work with across full-stack software development, relational databases, and enterprise IT networking."
        />

        <div className="mt-14 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {skillCategories.map((category, idx) => (
            <motion.article
              key={category.id}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.05 }}
              transition={{
                duration: 0.45,
                delay: idx * 0.06,
                ease: [0.22, 1, 0.36, 1],
              }}
              className={`group flex flex-col justify-between rounded-2xl border border-line bg-surface p-6 transition-all duration-300 hover:-translate-y-1 hover:border-gold/50 hover:shadow-card ${
                category.id === 'networking' ? 'md:col-span-2 lg:col-span-2' : ''
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[11px] font-medium tracking-[0.16em] text-gold">
                    {category.tag}
                  </span>
                  <span className="font-mono text-[11px] text-ink-secondary">
                    {category.items.length} skills
                  </span>
                </div>

                <h3 className="mt-3 font-display text-xl font-semibold text-ink-primary">
                  {category.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-ink-secondary">
                  {category.description}
                </p>
              </div>

              <div className="mt-6 flex flex-wrap gap-2.5">
                {category.items.map((skill) => (
                  <span
                    key={skill}
                    className="inline-flex items-center gap-2 rounded-lg border border-line bg-navy/90 px-3 py-2 text-xs font-medium text-ink-primary transition-colors duration-200 group-hover:border-line/90 hover:border-gold/60 hover:text-gold"
                  >
                    {getSkillIcon(skill)}
                    <span>{skill}</span>
                  </span>
                ))}
              </div>
            </motion.article>
          ))}
        </div>
      </div>
    </section>
  );
}
