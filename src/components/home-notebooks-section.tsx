"use client";

import Image from "next/image";
import Link from "next/link";
import { BookMarked, ExternalLink, ArrowUpRight } from "lucide-react";
import { Reveal } from "@/components/reveal";
import { TiltCard } from "@/components/motion-primitives";
import { AnimatedBackground } from "@/components/animated-background";
import { getNotebookCover } from "@/lib/notebook-cover";
import type { Notebook } from "@/types";

export function HomeNotebooksSection({
  notebooks,
  loadError = false,
}: {
  notebooks: Notebook[];
  loadError?: boolean;
}) {
  return (
    <section
      className="section section-dark bg-host home-notebooks-section"
      id="thu-vien-tai-lieu"
    >
      <AnimatedBackground
        theme="dark"
        intensity="section"
        blendTop="from-light"
        blendBottom="to-light"
      />

      <div className="container bg-content">
        <Reveal variant="up" className="section-heading section-heading-dark">
          <div>
            <span className="eyebrow eyebrow-dark">
              <BookMarked size={13} /> THƯ VIỆN NOTEBOOKLM CHUYÊN NGÀNH
            </span>
            <h2>Thư viện tài liệu</h2>
          </div>
          <div>
            <p>
              Tuyển tập sổ tay nghiên cứu NotebookLM chuyên sâu về điều dưỡng —
              tổng hợp giáo trình, phác đồ và câu hỏi ôn tập để mở học ngay trên
              NotebookLM.
            </p>
            <Link
              href="/dashboard/notebooks"
              className="text-link text-link-cyan"
            >
              Xem toàn bộ thư viện <ArrowUpRight size={15} />
            </Link>
          </div>
        </Reveal>

        {notebooks.length > 0 ? (
          <div className="home-notebooks-grid">
            {notebooks.map((item, index) => {
              const cover = getNotebookCover(item.category);
              return (
                <Reveal
                  key={item.id}
                  variant="up"
                  delay={index * 90}
                  className="home-video-slot"
                >
                  <TiltCard maxTilt={4} className="home-video-tilt">
                    <a
                      href={item.notebook_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="home-notebook-card"
                    >
                      <div className="notebook-cover-wrap">
                        <Image
                          src={cover.src}
                          alt={item.title}
                          fill
                          sizes="(max-width: 760px) 100vw, (max-width: 1120px) 50vw, 25vw"
                          className="notebook-cover-img"
                        />
                        <span className="home-video-badge">
                          {item.category || "NotebookLM"}
                        </span>
                      </div>
                      <div className="home-notebook-body">
                        <h3>{item.title}</h3>
                        <p>
                          {item.description ||
                            "Tài liệu học tập điều dưỡng tổng hợp trên Google NotebookLM."}
                        </p>
                        <span className="home-notebook-cta">
                          Mở trên NotebookLM <ExternalLink size={14} />
                        </span>
                      </div>
                    </a>
                  </TiltCard>
                </Reveal>
              );
            })}
          </div>
        ) : (
          <Reveal variant="up">
            <div className="home-notebooks-empty">
              <span className="round-icon round-icon-lg teal" aria-hidden="true">
                <BookMarked size={24} />
              </span>
              <h3>
                {loadError
                  ? "Tạm thời chưa tải được thư viện tài liệu"
                  : "Thư viện tài liệu NotebookLM đang được cập nhật"}
              </h3>
              <p>
                {loadError
                  ? "Vui lòng tải lại trang sau ít phút để xem các bộ tài liệu mới nhất."
                  : "Các bộ sổ tay học tập NotebookLM mới sẽ xuất hiện ngay tại đây khi được quản trị viên bổ sung."}
              </p>
            </div>
          </Reveal>
        )}
      </div>
    </section>
  );
}
