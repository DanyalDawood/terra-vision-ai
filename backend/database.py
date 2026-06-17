# ============================================================
# FILE: backend/database.py
# ============================================================

from sqlalchemy import (
    create_engine, Column, Integer, String, Float,
    Boolean, DateTime, ForeignKey, Text
)
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import relationship
from datetime import datetime

Base = declarative_base()


def create_database(engine):
    Base.metadata.create_all(bind=engine)
    print("✅ Database tables created/verified successfully.")


# ─────────────────────────────────────────────────────────────
#  Users
# ─────────────────────────────────────────────────────────────
class Users(Base):
    __tablename__ = 'users'

    user_id       = Column(Integer, primary_key=True, autoincrement=True)
    name          = Column(String(150), nullable=False)          # display name from SignupRequest
    email         = Column(String(255), unique=True, nullable=False)
    password_hash = Column(String(255), nullable=False)          # bcrypt hash
    is_active     = Column(Boolean, default=True)
    created_at    = Column(DateTime, default=datetime.utcnow)
    updated_at    = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # one user → many UserImages
    images = relationship("UserImages", back_populates="user")


# ─────────────────────────────────────────────────────────────
#  UserImages  (per-user gallery)
# ─────────────────────────────────────────────────────────────
class UserImages(Base):
    __tablename__ = 'user_images'

    id         = Column(Integer, primary_key=True, autoincrement=True)
    user_id    = Column(Integer, ForeignKey('users.user_id'), nullable=False)
    image_url  = Column(String(512), nullable=False)
    prompt     = Column(String(1000), nullable=True)             # prompt used to create it
    type       = Column(String(50),   nullable=True)             # "generate" | "inpaint"
    feedback   = Column(String(20),   nullable=True)             # "like" | "dislike" | NULL
    created_at = Column(DateTime, default=datetime.utcnow)

    user = relationship("Users", back_populates="images")


# ─────────────────────────────────────────────────────────────
#  Core image tables (unchanged)
# ─────────────────────────────────────────────────────────────
class Images(Base):
    __tablename__ = 'images'

    image_id   = Column(Integer, primary_key=True, autoincrement=True)
    image_url  = Column(String(255))
    created_at = Column(DateTime, default=datetime.utcnow)


class PresetImages(Base):
    __tablename__ = 'preset_images'

    preset_image_id = Column(Integer, primary_key=True, autoincrement=True)
    image_id        = Column(Integer, ForeignKey('images.image_id'))
    created_at      = Column(DateTime, default=datetime.utcnow)

    image = relationship("Images")


class DesignStyles(Base):
    __tablename__ = 'design_styles'

    style_id     = Column(Integer, primary_key=True, autoincrement=True)
    style_name   = Column(String(255))
    style_prompt = Column(String(2500), nullable=True)
    image_url    = Column(String(255))
    created_at   = Column(DateTime, default=datetime.utcnow)


class AIInput(Base):
    __tablename__ = 'ai_input'

    input_id          = Column(Integer, primary_key=True, autoincrement=True)
    input_image_id    = Column(Integer, ForeignKey('images.image_id'))
    Is_preset_image   = Column(Boolean, nullable=False)
    Is_output_image   = Column(Boolean, nullable=False)
    style_id          = Column(Integer, ForeignKey('design_styles.style_id'))
    ai_creativity     = Column(Float,   nullable=False)
    number_of_designs = Column(Integer, nullable=False)
    instructions      = Column(String(255))
    created_at        = Column(DateTime, default=datetime.utcnow)

    image = relationship("Images")
    style = relationship("DesignStyles")


class AIOutput(Base):
    __tablename__ = 'ai_output'

    output_id       = Column(Integer, primary_key=True, autoincrement=True)
    input_id        = Column(Integer, ForeignKey('ai_input.input_id'), nullable=False)
    output_image_id = Column(Integer)
    feedback        = Column(String(255))
    created_at      = Column(DateTime, default=datetime.utcnow)
    updated_at      = Column(DateTime, default=datetime.utcnow)

    ai_input = relationship("AIInput")


class SavedOutput(Base):
    __tablename__ = 'saved_output'

    saved_output_id = Column(Integer, primary_key=True, autoincrement=True)
    output_id       = Column(Integer, ForeignKey('ai_output.output_id'), nullable=False)
    saved_at        = Column(DateTime, default=datetime.utcnow)

    ai_output = relationship("AIOutput")