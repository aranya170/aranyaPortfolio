import React, { useEffect, useRef } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Icon from "./Icons";
import "../styles/About.css";
import { usePortfolio } from "../context/PortfolioContext";
import { assetUrl } from "../services/api";
import { sanitizeHtml } from "../utils/sanitizeHtml";
import { foundEgg } from "./EasterEggs";
import { makeMultiClick, replayClass } from "./tripleClick";

gsap.registerPlugin(ScrollTrigger);

const About = () => {
  const { portfolio } = usePortfolio();
  const aboutData = portfolio.about;

  const aboutRef = useRef(null);
  const photoRef = useRef(null);

  // Easter egg 3: three clicks on the photo
  const onPhotoClick = useRef(
    makeMultiClick(() => {
      replayClass(photoRef.current, "egg-wiggle");
      foundEgg("photo", "Hey! Personal space. (That is my good side, though.)");
    })
  ).current;

  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.fromTo(
        ".about-title",
        { y: 30, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.6,
          ease: "power2.out",
          scrollTrigger: {
            trigger: "#about",
            start: "top 85%",
            toggleActions: "play none none reverse",
          },
        }
      );

      gsap.fromTo(
        ".about-flex-container > *",
        { y: 30, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.8,
          stagger: 0.15,
          ease: "power2.out",
          scrollTrigger: {
            trigger: ".about-content",
            start: "top 80%",
            toggleActions: "play none none reverse",
          },
        }
      );
    }, aboutRef);

    return () => ctx.revert();
  }, [aboutData]);

  const paragraphs = Array.isArray(aboutData.paragraphs) ? aboutData.paragraphs : [];

  return (
    <section id="about" ref={aboutRef}>
      <div className="about-content">
        <div className="about-flex-container">
          <div className="about-image-container">
            <img 
              src={assetUrl(aboutData.profile_image) || "/assets/Aranya Kishor Das.png"} 
              alt="Aranya Kishor Das, AI researcher and robotics engineer from Bangladesh"
              width="450"
              height="450"
              loading="lazy" 
              className="about-profile-image"
              ref={photoRef}
              onClick={onPhotoClick}
            />
          </div>
          
          <div className="about-text-content">
            <div className="section-header">
              <h2 className="section-title about-title">{aboutData.title || "About Me"}</h2>
            </div>

            <div className="about-description">
              {paragraphs.map((para, idx) => (
                <p
                  key={idx}
                  dangerouslySetInnerHTML={{ __html: sanitizeHtml(para) }}
                />
              ))}
            </div>

            <p className="about-timeline-link">
              <a href="#timeline">
                {aboutData.timeline_link_text || "View my timeline to learn more about my journey"}{" "}
                &rarr;
              </a>
            </p>
            <div className="about-actions">
              <a href="#contact" className="resume-button btn-effect">
                {aboutData.contact_button_text || "Get in Touch"} <Icon name="Mail" className="button-icon" />
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default About;
